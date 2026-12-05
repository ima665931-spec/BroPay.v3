import type { PromoBanner } from '../types/bropay';
import bannerReferralGoldImg from '../assets/images/banner_referral_gold_1795453637773.jpg';
import bannerGoldBullionImg from '../assets/images/banner_gold_bullion_1795453637958.jpg';
import bannerWalletShieldImg from '../assets/images/banner_wallet_shield_1795453638077.jpg';

export const PROMO_BANNERS: PromoBanner[] = [
  {
    id: 'banner-referral',
    eyebrow: 'Refer & Earn Program',
    title: 'Earn +250 Bonus Points per Friend',
    subtitle: 'Share your BroPay invite code and redeem points straight into wallet cash.',
    ctaLabel: 'Invite Friends',
    targetTab: 'profile',
    accentVariant: 'carbon',
    imageSrc: bannerReferralGoldImg,
    imageAlt: '24K gold referral coin and metallic ribbon artwork',
  },
  {
    id: 'banner-1',
    eyebrow: 'Featured Plan',
    title: 'Earn 11.4% p.a. with Prime Fixed Yield',
    subtitle: '0% platform fee · 3.7% instant commission · Flexible exit.',
    ctaLabel: 'Place Order',
    targetTab: 'order',
    targetPlanId: 'plan-prime-yield',
    accentVariant: 'gold',
  },
  {
    id: 'banner-2',
    eyebrow: '24K Digital Gold',
    title: 'Zero making charges on Gold Vault',
    subtitle: 'Insured 999.9 purity starting from ₹500.',
    ctaLabel: 'Order Gold',
    targetTab: 'order',
    targetPlanId: 'plan-sovereign-gold',
    accentVariant: 'carbon',
    imageSrc: bannerGoldBullionImg,
    imageAlt: 'Stacked 24K gold bullion bars artwork',
  },
  {
    id: 'banner-3',
    eyebrow: 'Settlement Window',
    title: '24x7 IMPS Settlement Window in 10s',
    subtitle: 'Move money from wallet to bank anytime.',
    ctaLabel: 'Open Wallet',
    targetTab: 'wallet',
    accentVariant: 'amber',
    imageSrc: bannerWalletShieldImg,
    imageAlt: 'Matte black and brushed gold security vault emblem artwork',
  },
];
