/**
 * Service de classification fine des intentions et d'extraction d'entités pour Vicky IA.
 * Tolérant aux fautes d'orthographe, abréviations, tournures familières et nouchi ivoirien.
 */

// Normalisation des chaînes pour recherche sémantique robuste
export const normalizeText = (text = '') => {
  return String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
};

// Regex de détection du numéro de commande Vicky-Shop
export const ORDER_CODE_REGEX = /\b(CMD-[A-Z0-9]+)\b/i;

// Catégories reconnues du catalogue Vicky-Shop
export const KNOWN_CATEGORIES = [
  'robes', 'robe', 'chaussures', 'chaussure', 'baskets', 'basket', 'sacs', 'sac',
  'chemises', 'chemise', 'pantalons', 'pantalon', 'vestes', 'veste',
  't-shirts', 't-shirt', 'accessoires', 'montres', 'montre', 'bijoux',
  'high-tech', 'electronique', 'telephone', 'ecouteurs', 'casque', 'parfum', 'parfums'
];

/**
 * Extrait le budget déclaré par l'utilisateur (min/max en FCFA).
 * Exemples gérés : "moins de 15 000", "budget 20k", "entre 10 000 et 25 000", "max 30000 FCFA".
 */
export const extractBudget = (rawText = '') => {
  const norm = normalizeText(rawText);
  let minPrice = null;
  let maxPrice = null;

  // Conversion "15k" -> "15000"
  const expanded = norm.replace(/(\d+)\s*k\b/g, (_, num) => `${num}000`);

  // Cas : "entre X et Y"
  const rangeMatch = expanded.match(/entre\s+(\d[\d\s]*)\s+et\s+(\d[\d\s]*)/);
  if (rangeMatch) {
    const minVal = parseInt(rangeMatch[1].replace(/\s+/g, ''), 10);
    const maxVal = parseInt(rangeMatch[2].replace(/\s+/g, ''), 10);
    if (!isNaN(minVal) && !isNaN(maxVal)) {
      return { minPrice: Math.min(minVal, maxVal), maxPrice: Math.max(minVal, maxVal) };
    }
  }

  // Cas : "moins de X", "max X", "maximum X", "jusqu'a X", "au plus X"
  const maxMatch = expanded.match(/(?:moins\s+de|max|maximum|jusqu['’]?a|au\s+plus|budget\s+de)\s+(\d[\d\s]*)/);
  if (maxMatch) {
    const val = parseInt(maxMatch[1].replace(/\s+/g, ''), 10);
    if (!isNaN(val) && val > 0) {
      maxPrice = val;
    }
  }

  // Cas : "plus de X", "au moins X", "a partir de X"
  const minMatch = expanded.match(/(?:plus\s+de|au\s+moins|[aà]\s+partir\s+de|min|minimum)\s+(\d[\d\s]*)/);
  if (minMatch) {
    const val = parseInt(minMatch[1].replace(/\s+/g, ''), 10);
    if (!isNaN(val) && val > 0) {
      minPrice = val;
    }
  }

  return { minPrice, maxPrice };
};

/**
 * Détecte si le message est une question de suivi dépendant du contexte précédent.
 */
export const isFollowUpQuestion = (rawText = '') => {
  const norm = normalizeText(rawText);
  const followUpPatterns = [
    /^(et\s+)?(combien|quel\s+est\s+le\s+prix|le\s+tarif|c['’]est\s+combien)/,
    /^(et\s+)?(comment\s+je\s+(fais|commande|l['’]achete|peux\s+l['’]avoir))/,
    /^(et\s+)?(montre|propose|donne)[- ]moi\s+d['’]autre(s)?/,
    /^(tu\s+as\s+en|il\s+y\s+a\s+en|dispo\s+en)\s+(rouge|noir|blanc|bleu|vert|jaune|s|m|l|xl|\d{2})/i,
    /^(et\s+)?la\s+livraison\s*\??$/i,
    /^(et\s+)?pour\s+(les\s+tailles|l['’]echange|le\s+retour)\s*\??$/i,
    /^c['’]est\s+(garanti|original|authentique|disponible)\s*\??$/i,
  ];

  return followUpPatterns.some((pattern) => pattern.test(norm));
};

/**
 * Identifie l'intention principale d'un message utilisateur.
 */
export const classifyUserIntent = (rawText = '', previousSubject = null) => {
  const norm = normalizeText(rawText);
  const budget = extractBudget(rawText);
  const hasOrderCode = ORDER_CODE_REGEX.test(rawText);
  const isFollowUp = isFollowUpQuestion(rawText);

  // 1. Réclamation / Problème / Support humain
  if (/\b(drap|litige|probleme|reclamation|plainte|arnaque|erreur|abime|vole|trompe|scam|fraud|complaint)\b/.test(norm)) {
    return { type: 'SUPPORT_COMPLAINT', budget, isFollowUp };
  }

  // 2. Présentation générale & Différence client/vendeur
  if (/\b(c['’]est quoi (?:vicky|vickyshop)|qui etes vous|presentation|comment fonctionne (?:vicky|vickyshop|la plateforme)|pourquoi (?:vicky|vickyshop)|avantages?|difference client vendeur|what is (?:vicky|vickyshop))\b/.test(norm)) {
    return { type: 'PLATFORM_ABOUT', budget, isFollowUp };
  }

  // 3. Avis clients & Étoiles
  if (/\b(avis|noter|etoile|commentaire|avis verifie|review|rating|feedback)\b/.test(norm)) {
    return { type: 'REVIEW_GUIDE', budget, isFollowUp };
  }

  // 4. Gestion Vendeur & Ajout d'articles (hors panier/favoris client)
  if (
    (/\b(vendre|vendeur|boutique|djandjou|fournisseur|how to sell|seller)\b/.test(norm) ||
      (/\b(ajouter|creer|publier|mettre en vente|enregistrer)\b/.test(norm) &&
        /\b(article|produit|robe|chaussure|catalogue|photo)\b/.test(norm) &&
        !/\b(panier|favori|favoris|wishlist)\b/.test(norm)))
  ) {
    return { type: 'SELLER_GUIDE', budget, isFollowUp };
  }

  // 5. Suivi de commande
  if (hasOrderCode || /\b(suivre|suivi|statut|colis|arrive quand|ou est mon colis|ou en est|track|tracking|where is my order)\b/.test(norm)) {
    return { type: 'ORDER_TRACKING', budget, isFollowUp, orderCode: rawText.match(ORDER_CODE_REGEX)?.[1] || null };
  }

  // 6. Comment commander / Guide d'achat
  if (
    (/\b(comment|passer|faire|effectuer|valider|how to)\b/.test(norm) &&
    /\b(commande|commander|achat|acheter|buy|order)\b/.test(norm))
  ) {
    return { type: 'ORDER_GUIDE', budget, isFollowUp };
  }

  // 7. Modalités de paiement (Cash on Delivery)
  if (/\b(paiement|payer|especes|cash|argent|regler|orange money|wave|moov|mtn|carte bancaire|payment|pay)\b/.test(norm)) {
    return { type: 'PAYMENT_INFO', budget, isFollowUp };
  }

  // 8. Frais et délais de livraison
  if (/\b(livraison|frais|delai|expedition|vous livrez|abidjan|yopougon|cocody|koumassi|marcory|bouake|delivery|shipping|ship)\b/.test(norm)) {
    return { type: 'DELIVERY_INFO', budget, isFollowUp };
  }

  // 9. Échanges, tailles et retours sous 48h
  if (/\b(echange|echanger|taille|pointure|retour|retourner|essayer|essayage|rembourser|return|exchange|refund)\b/.test(norm)) {
    return { type: 'EXCHANGE_RETURN', budget, isFollowUp };
  }

  // 10. Recommandations personnalisées & Idées cadeaux
  if (/\b(conseille|recommande|idee\s+(?:de\s+)?cadeau|pour un cadeau|cadeau|choisir|selectionne|recommend|gift)\b/.test(norm)) {
    return { type: 'RECOMMENDATION_SEEK', budget, isFollowUp };
  }

  // 11. Comparaison de produits
  if (/\b(comparer|comparaison|difference|lequel est mieux|laquelle est mieux|le meilleur entre|compare)\b/.test(norm)) {
    return { type: 'PRODUCT_COMPARE', budget, isFollowUp };
  }

  // 12. Mot de passe oublié / Sécurité du compte
  if (/\b(mot de passe oublie|reinitialis\w*|changer.*mot de passe|recuperer.*compte|compte bloque|verrouille|forgot password|reset password)\b/.test(norm)) {
    return { type: 'PASSWORD_RESET', budget, isFollowUp };
  }

  // 13. Création de compte / Connexion / Profil
  if (/\b(creer un compte|inscription|inscrire|connexion|connecter|mon compte|mon profil|modifier.*profil|login|signup|register)\b/.test(norm)) {
    return { type: 'ACCOUNT_INFO', budget, isFollowUp };
  }

  // 14. Codes promo, Vente Flash, Newsletter & Réductions
  if (/\b(promo|promotion|code promo|reduction|remise|vente flash|flash|solde|bon d['’]achat|newsletter|coupon|discount)\b/.test(norm)) {
    return { type: 'PROMO_FLASH', budget, isFollowUp };
  }

  // 15. Contact, Adresse, Horaires & Service Client
  if (/\b(contact|contacter|telephone|numero|whatsapp|email|mail|adresse|ou etes vous|localisation|horaire|ouvert|ferme|cocody|service client)\b/.test(norm)) {
    return { type: 'CONTACT_INFO', budget, isFollowUp };
  }

  // 16. Panier, Favoris & Wishlist
  if (/\b(panier|favori|favoris|wishlist|liste d['’]envie|vider le panier|retirer du panier|sauvegarder)\b/.test(norm)) {
    return { type: 'CART_WISHLIST', budget, isFollowUp };
  }

  // 17. Sécurité, Fiabilité & Données personnelles
  if (/\b(securite|securise|fiable|confiance|donnees personnelles|confidentialite|protege|sur|vrai site|authentique)\b/.test(norm)) {
    return { type: 'SECURITY_PRIVACY', budget, isFollowUp };
  }

  // 18. Catégories disponibles & Contenu de la boutique
  if (/\b(categorie|categories|que vendez|vous vendez quoi|types? de produits?|rayons?|high-tech|electronique|pret-a-porter)\b/.test(norm)) {
    return { type: 'CATEGORIES_LIST', budget, isFollowUp };
  }

  // 19. Remerciements, Clôture & Acquiescement
  if (/^(merci|thanks|thank you|top|super|parfait|genial|cool|d['’]accord|ok|okay|c['’]est note|entendu|au revoir|bonne journee|bonne soiree|a bientot)\b/.test(norm)) {
    return { type: 'GRATITUDE', budget, isFollowUp };
  }

  // 20. Salutations simples
  if (/^(bonjour|bonsoir|salut|coucou|hello|hi|hey|yo|bjr|bsr)\b/.test(norm)) {
    return { type: 'GREETING', budget, isFollowUp };
  }

  // 21. Recherche produit (explicite ou par budget ou question de suivi)
  const hasProductKeywords = /\b(produit|article|robe|chaussure|basket|sac|pantalon|chemise|veste|montre|bijou|parfum|ecouteur|telephone|casque|prix|combien|stock|disponible|modele|catalogue|shoes|dress|pants|shirt|bag)\b/.test(norm);
  if (hasProductKeywords || budget.maxPrice !== null || budget.minPrice !== null || (isFollowUp && previousSubject)) {
    return { type: 'PRODUCT_SEARCH', budget, isFollowUp };
  }

  return { type: 'GENERAL_INQUIRY', budget, isFollowUp };
};
