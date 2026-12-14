/**
 * Réponses détaillées de Vicky IA sur toutes les fonctionnalités de la plateforme Vicky-Shop.
 * Module séparé pour garantir la modularité et rester <= 325 lignes.
 */

export const getPlatformIntentResponse = (intentType, lower, products = []) => {
  // Remerciements / Acquiescement / Au revoir
  if (intentType === 'GRATITUDE' || /^(merci|super|parfait|genial|ok|d['’]accord|au revoir|bonne journee|bonne soiree)\b/.test(lower)) {
    if (/^(au revoir|bonne journee|bonne soiree|a bientot)/.test(lower)) {
      return 'Avec grand plaisir ! Merci pour votre visite sur **Vicky-Shop**. À très bientôt pour votre prochain shopping à Abidjan ! 😊';
    }
    return 'Je vous en prie, c\'est avec grand plaisir ! 😊\n\n' +
      'N\'hésitez pas si vous avez besoin d\'aide pour trouver un article, suivre une commande ou utiliser une fonctionnalité de Vicky-Shop.';
  }

  // Mot de passe oublié / Récupération de compte
  if (intentType === 'PASSWORD_RESET' || /\b(mot de passe oublie|reinitialis|changer.*mot de passe|compte bloque)\b/.test(lower)) {
    return '🔐 **Réinitialiser ou modifier votre mot de passe sur Vicky-Shop** :\n\n' +
      '1️⃣ Cliquez sur **« Connexion »** puis sur le lien **« Mot de passe oublié ? »**.\n' +
      '2️⃣ Saisissez votre adresse email : vous recevrez un lien sécurisé valable **15 minutes**.\n' +
      '3️⃣ Si vous êtes déjà connecté(e), rendez-vous dans **Paramètres & Profil > Sécurité** pour modifier votre mot de passe.\n\n' +
      '[ACTION:AUTH_MODAL]';
  }

  // Codes promo, Vente Flash & Newsletter
  if (intentType === 'PROMO_FLASH' || /\b(promo|code promo|reduction|remise|vente flash|solde|bon d['’]achat|newsletter)\b/.test(lower)) {
    return '🔥 **Promotions, Ventes Flash & Codes Promo Vicky-Shop** :\n\n' +
      '• **Vente Flash** : Profitez de réductions allant jusqu\'à **-50 %** dans la rubrique « Vente Flash » du menu.\n' +
      '• **Code Promo** : Saisissez votre code promo (ex. **VICKY10** ou celui reçu par email) directement dans le formulaire de validation de commande pour appliquer la remise automatiquement.\n' +
      '• **Newsletter VIP** : Inscrivez-vous en bas de page pour recevoir un bon d\'achat de **5 000 FCFA** et nos offres privées.\n' +
      '• **Livraison Offerte** : Automatique dès **50 000 FCFA** d\'achats !';
  }

  // Contact, Adresse & Horaires
  if (intentType === 'CONTACT_INFO' || /\b(contact|telephone|numero|whatsapp|email|adresse|ou etes vous|horaire|cocody)\b/.test(lower)) {
    return '📞 **Contacter Vicky-Shop** :\n\n' +
      '• **Téléphone & WhatsApp** : **+225 05 54 72 65 74**\n' +
      '• **Email officiel** : **contact@vickyshop.ci**\n' +
      '• **Localisation** : Cocody Angré, Abidjan — Côte d\'Ivoire\n' +
      '• **Service Client** : Disponible **7j/7** pour vous accompagner.\n\n' +
      '[ACTION:WHATSAPP_SUPPORT]';
  }

  // Panier & Favoris
  if (intentType === 'CART_WISHLIST' || /\b(panier|favori|favoris|wishlist)\b/.test(lower)) {
    return '🛍️ **Gérer votre Panier et vos Favoris** :\n\n' +
      '• **Panier** : Cliquez sur « Ajouter au panier » sur n\'importe quel article, puis sur l\'icône panier en haut à droite pour ajuster les quantités, appliquer un code promo et finaliser la commande.\n' +
      '• **Favoris (Cœur)** : Sauvegardez vos coups de cœur en cliquant sur le cœur d\'un produit pour les retrouver plus tard.\n' +
      '• **Astuce** : Dès **50 000 FCFA** dans votre panier, la livraison devient **gratuite** !';
  }

  // Sécurité, Confidentialité & Confiance
  if (intentType === 'SECURITY_PRIVACY' || /\b(securite|securise|fiable|confiance|donnees|confidentialite)\b/.test(lower)) {
    return '🛡️ **Sécurité et Confidentialité sur Vicky-Shop** :\n\n' +
      '• **Paiement sans risque** : Vous ne saisissez aucune carte bancaire en ligne et payez uniquement en espèces après contrôle du colis.\n' +
      '• **Protection du compte** : Vos mots de passe sont chiffrés (`bcrypt`), vos sessions utilisent des cookies sécurisés (`HttpOnly`) et vos données restent strictement privées.\n' +
      '• **Achats vérifiés** : Les vendeurs sont contrôlés et chaque client dispose de 48h ouvrées pour demander un échange de taille.';
  }

  // Catégories disponibles
  if (intentType === 'CATEGORIES_LIST' || /\b(categorie|categories|que vendez|vous vendez quoi|high-tech|rayons)\b/.test(lower)) {
    return '✨ **Nos Univers & Catégories sur Vicky-Shop** :\n\n' +
      '• **Mode & Prêt-à-porter** : Robes, chemises, ensembles, pantalons, vestes et t-shirts tendance.\n' +
      '• **Chaussures & Maroquinerie** : Baskets, talons, mocassins, sacs à main et sacs de ville.\n' +
      '• **High-Tech & Équipements** : Montres connectées, écouteurs et gadgets pratiques.\n' +
      '• **Accessoires & Beauté** : Bijoux, lunettes, ceintures et parfums.\n\n' +
      'Dites-moi ce que vous recherchez ou votre budget en FCFA et je vous propose les meilleurs articles en stock !';
  }

  // Comparaison de produits
  if (intentType === 'PRODUCT_COMPARE') {
    if (products.length >= 2) {
      const top = products.slice(0, 3);
      const comparison = top.map((p) =>
        `• **${p.title}** (${p.category}) — **${p.price?.toLocaleString('fr-FR')} FCFA** | Stock : ${p.inStock ? 'Disponible' : 'Rupture'}\n[ACTION:VIEW_PRODUCT:${p.slug || p._id}]`
      ).join('\n\n');
      return `Voici les articles correspondants pour vous aider à comparer :\n\n${comparison}\n\nSouhaitez-vous plus de détails sur l'un de ces modèles ?`;
    }
    return 'Pour comparer des articles, indiquez-moi les deux produits ou la catégorie qui vous intéresse (ex: *« comparer les robes »* ou *« comparer les montres »*) avec votre budget en FCFA.';
  }

  return null;
};
