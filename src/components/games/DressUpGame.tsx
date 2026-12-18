import React, { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  Sparkles,
  Trophy,
  Camera,
  Wand2,
  Shirt,
  Scissors,
  Footprints,
  Gem,
  Image as ImageIcon,
  Award,
  Crown,
  Star,
} from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { soundManager } from '../../utils/audio';
import { createGameStage, BurstSystem, disposeObject3D } from './three/threeUtils';

type WardrobeCategory = 'hair' | 'top' | 'bottom' | 'shoes' | 'accessory' | 'background';

interface WardrobeItem {
  id: string;
  name: string;
  category: WardrobeCategory;
  previewColor: string;
  accentColor: string;
  styleTags: string[];
  vibe: string;
}

const THEMES = [
  {
    id: 'red-carpet',
    name: 'Red Carpet Gala',
    description: 'Hollywood premiere, high glamour, couture silhouettes and diamond accessories',
    targetTags: ['glam', 'couture', 'luxury', 'sparkle'],
  },
  {
    id: 'cyberpunk',
    name: 'Neon Cyberpunk',
    description: 'Futuristic street circuit, glowing trims, chrome skirts and tactical visors',
    targetTags: ['neon', 'cyber', 'streetwear', 'futuristic'],
  },
  {
    id: 'royal-ball',
    name: 'Royal Palace Ball',
    description: 'Fairytale ballroom, gilded corsets, layered tulle gowns and jeweled tiaras',
    targetTags: ['royal', 'vintage', 'luxury', 'elegant'],
  },
  {
    id: 'beach-festival',
    name: 'Sunset Beach Fest',
    description: 'Boho sunset stage, breezy linen cuts, woven sandals and tinted sunglasses',
    targetTags: ['summer', 'casual', 'boho', 'colorful'],
  },
  {
    id: 'paris-chic',
    name: 'Paris Chic Bistro',
    description: 'Tailored autumn layers, classic berets, wide-leg trousers and sleek booties',
    targetTags: ['chic', 'classy', 'stylish', 'modern'],
  },
];

const WARDROBE_ITEMS: WardrobeItem[] = [
  // Hairstyles
  { id: 'hair-glam-waves', name: 'Golden Glam Waves', category: 'hair', previewColor: '#EAB308', accentColor: '#FEF08A', styleTags: ['glam', 'luxury', 'elegant'], vibe: 'Hollywood starlet curls' },
  { id: 'hair-neon-bob', name: 'Cyber Neon Bob', category: 'hair', previewColor: '#EC4899', accentColor: '#22D3EE', styleTags: ['neon', 'cyber', 'futuristic'], vibe: 'Electric asymmetrical cut' },
  { id: 'hair-royal-updo', name: 'Empress Braided Updo', category: 'hair', previewColor: '#7C3AED', accentColor: '#FACC15', styleTags: ['royal', 'vintage', 'elegant'], vibe: 'Sculpted palace crown updo' },
  { id: 'hair-beach-curls', name: 'Sunkissed Beach Waves', category: 'hair', previewColor: '#EA580C', accentColor: '#FDBA74', styleTags: ['summer', 'boho', 'casual'], vibe: 'Breezy sunset waves' },
  { id: 'hair-chic-beret', name: 'Parisian Beret & Bob', category: 'hair', previewColor: '#334155', accentColor: '#F43F5E', styleTags: ['chic', 'classy', 'stylish'], vibe: 'Classic French beret cut' },
  { id: 'hair-punk-spikes', name: 'Holo Twin Buns', category: 'hair', previewColor: '#06B6D4', accentColor: '#A855F7', styleTags: ['cyber', 'neon', 'futuristic'], vibe: 'Holographic space buns' },

  // Tops & Bodices
  { id: 'top-glam-gown', name: 'Silk Starlight Bodice', category: 'top', previewColor: '#E11D48', accentColor: '#FDA4AF', styleTags: ['glam', 'couture', 'luxury'], vibe: 'Draped crimson velvet top' },
  { id: 'top-cyber-jacket', name: 'Holographic LED Bomber', category: 'top', previewColor: '#7C3AED', accentColor: '#22D3EE', styleTags: ['neon', 'cyber', 'streetwear'], vibe: 'Fiber-optic street jacket' },
  { id: 'top-royal-corset', name: 'Gold-Embroidered Corset', category: 'top', previewColor: '#CA8A04', accentColor: '#FEF08A', styleTags: ['royal', 'vintage', 'luxury'], vibe: 'Gilded royal satin bodice' },
  { id: 'top-beach-crop', name: 'Boho Crochet Halter', category: 'top', previewColor: '#F59E0B', accentColor: '#FDE68A', styleTags: ['summer', 'boho', 'casual'], vibe: 'Sun-woven festival crop' },
  { id: 'top-chic-blazer', name: 'Oversized Camel Blazer', category: 'top', previewColor: '#92400E', accentColor: '#FDE68A', styleTags: ['chic', 'classy', 'stylish'], vibe: 'Tailored Parisian suiting' },
  { id: 'top-diamond-bustier', name: 'Crystal Chandelier Top', category: 'top', previewColor: '#0EA5E9', accentColor: '#E0F2FE', styleTags: ['glam', 'sparkle', 'luxury'], vibe: 'Faceted diamond fringe' },

  // Bottoms & Skirts
  { id: 'bottom-mer-skirt', name: 'Sequined Mermaid Train', category: 'bottom', previewColor: '#BE123C', accentColor: '#F43F5E', styleTags: ['glam', 'couture', 'sparkle'], vibe: 'Floor-length sculpted flare' },
  { id: 'bottom-cargo-holo', name: 'Cyberpunk Cargo Joggers', category: 'bottom', previewColor: '#86198F', accentColor: '#22D3EE', styleTags: ['cyber', 'streetwear', 'neon'], vibe: 'Utility pocket streetwear' },
  { id: 'bottom-ballroom-skirt', name: 'Tiered Tulle Ball Skirt', category: 'bottom', previewColor: '#7E22CE', accentColor: '#E9D5FF', styleTags: ['royal', 'luxury', 'elegant'], vibe: 'Voluminous layered satin' },
  { id: 'bottom-beach-shorts', name: 'Sunset Linen Wrap Skirt', category: 'bottom', previewColor: '#EA580C', accentColor: '#FDBA74', styleTags: ['summer', 'casual', 'boho'], vibe: 'Breezy beach wrap silhouette' },
  { id: 'bottom-pleated-plaid', name: 'Pleated Cashmere Trousers', category: 'bottom', previewColor: '#334155', accentColor: '#94A3B8', styleTags: ['chic', 'classy', 'stylish'], vibe: 'High-waisted wide leg cut' },
  { id: 'bottom-metallic-mini', name: 'Liquid Chrome Mini', category: 'bottom', previewColor: '#0284C7', accentColor: '#BAE6FD', styleTags: ['futuristic', 'neon', 'glam'], vibe: 'Mirror-sheen runway mini' },

  // Shoes
  { id: 'shoes-glass-heels', name: 'Crystal Stiletto Pumps', category: 'shoes', previewColor: '#E11D48', accentColor: '#FDA4AF', styleTags: ['glam', 'luxury', 'couture'], vibe: 'Sculpted runway pumps' },
  { id: 'shoes-cyber-boots', name: 'Neon Platform Stompers', category: 'shoes', previewColor: '#C026D3', accentColor: '#22D3EE', styleTags: ['cyber', 'neon', 'streetwear'], vibe: 'LED-soled high boots' },
  { id: 'shoes-royal-slippers', name: 'Gold Velvet Slippers', category: 'shoes', previewColor: '#CA8A04', accentColor: '#FEF08A', styleTags: ['royal', 'vintage', 'elegant'], vibe: 'Imperial court flats' },
  { id: 'shoes-beach-sandals', name: 'Woven Gladiator Sandals', category: 'shoes', previewColor: '#D97706', accentColor: '#FDE68A', styleTags: ['summer', 'boho', 'casual'], vibe: 'Strappy sun sandals' },
  { id: 'shoes-chic-loafers', name: 'Patent Leather Booties', category: 'shoes', previewColor: '#1E293B', accentColor: '#CBD5E1', styleTags: ['chic', 'classy', 'stylish'], vibe: 'Polished Parisian heels' },

  // Accessories
  { id: 'acc-diamond-choker', name: 'Diamond Choker', category: 'accessory', previewColor: '#38BDF8', accentColor: '#FFFFFF', styleTags: ['glam', 'luxury', 'sparkle'], vibe: 'Luminous collar necklace' },
  { id: 'acc-cyber-visor', name: 'HUD Cybernetic Visor', category: 'accessory', previewColor: '#06B6D4', accentColor: '#67E8F9', styleTags: ['cyber', 'futuristic', 'neon'], vibe: 'Glowing visor shades' },
  { id: 'acc-tiara', name: 'Sapphire Monarch Tiara', category: 'accessory', previewColor: '#EAB308', accentColor: '#38BDF8', styleTags: ['royal', 'luxury', 'elegant'], vibe: 'Crested royal crown' },
  { id: 'acc-beach-shades', name: 'Golden Retro Sunglasses', category: 'accessory', previewColor: '#F59E0B', accentColor: '#78350F', styleTags: ['summer', 'casual', 'boho'], vibe: 'Oversized sun frames' },
  { id: 'acc-designer-bag', name: 'Quilted Handbag', category: 'accessory', previewColor: '#BE123C', accentColor: '#FACC15', styleTags: ['chic', 'classy', 'stylish'], vibe: 'Chain-strap tote' },

  // Backgrounds
  { id: 'bg-red-carpet', name: 'Hollywood Red Carpet', category: 'background', previewColor: '#7F1D1D', accentColor: '#FACC15', styleTags: ['glam', 'luxury'], vibe: 'Runway spotlights & carpet' },
  { id: 'bg-cyber-city', name: 'Neo-Shibuya Neon Street', category: 'background', previewColor: '#3B0764', accentColor: '#22D3EE', styleTags: ['cyber', 'neon'], vibe: 'Skyline towers & neon' },
  { id: 'bg-royal-palace', name: 'Versailles Ballroom', category: 'background', previewColor: '#713F12', accentColor: '#FDE047', styleTags: ['royal', 'vintage'], vibe: 'Chandelier & marble arch' },
  { id: 'bg-golden-beach', name: 'Sunset Tropic Oasis', category: 'background', previewColor: '#9A3412', accentColor: '#FDBA74', styleTags: ['summer', 'boho'], vibe: 'Palms & twilight waves' },
  { id: 'bg-paris-cafe', name: 'Montmartre Paris Bistro', category: 'background', previewColor: '#1E293B', accentColor: '#94A3B8', styleTags: ['chic', 'classy'], vibe: 'Eiffel twilight backdrop' },
];

const WardrobeItemSwatch: React.FC<{ item: WardrobeItem }> = ({ item }) => {
  switch (item.category) {
    case 'hair':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10" fill="none" aria-hidden="true">
          <path d="M12 28C12 16 18 10 24 10C30 10 36 16 36 28C33 22 30 19 24 19C18 19 15 22 12 28Z" fill={item.previewColor} stroke={item.accentColor} strokeWidth="2" />
          {item.id === 'hair-chic-beret' && (
            <ellipse cx="26" cy="11" rx="11" ry="4.5" transform="rotate(-10 26 11)" fill={item.accentColor} />
          )}
          {item.id === 'hair-punk-spikes' && (
            <>
              <circle cx="14" cy="12" r="5" fill={item.previewColor} stroke={item.accentColor} strokeWidth="1.5" />
              <circle cx="34" cy="12" r="5" fill={item.previewColor} stroke={item.accentColor} strokeWidth="1.5" />
            </>
          )}
        </svg>
      );
    case 'top':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10" fill="none" aria-hidden="true">
          <path d="M13 12L19 9L24 14L29 9L35 12L41 21L35 24L33 20V39H15V20L13 24L7 21L13 12Z" fill={item.previewColor} stroke={item.accentColor} strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );
    case 'bottom':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10" fill="none" aria-hidden="true">
          {item.id.includes('trousers') || item.id.includes('cargo') ? (
            <path d="M15 9H33L36 41H27L24 23L21 41H12L15 9Z" fill={item.previewColor} stroke={item.accentColor} strokeWidth="1.8" strokeLinejoin="round" />
          ) : (
            <path d="M16 9H32L39 40H9L16 9Z" fill={item.previewColor} stroke={item.accentColor} strokeWidth="1.8" strokeLinejoin="round" />
          )}
        </svg>
      );
    case 'shoes':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10" fill="none" aria-hidden="true">
          <path d="M10 31L18 19L24 26L38 30V35H10V31Z" fill={item.previewColor} stroke={item.accentColor} strokeWidth="1.8" strokeLinejoin="round" />
          <line x1="13" y1="35" x2="13" y2="41" stroke={item.accentColor} strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'accessory':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10" fill="none" aria-hidden="true">
          {item.id === 'acc-tiara' ? (
            <path d="M9 32L12 17L19 24L24 13L29 24L36 17L39 32H9Z" fill={item.previewColor} stroke={item.accentColor} strokeWidth="2" />
          ) : item.id === 'acc-cyber-visor' || item.id === 'acc-beach-shades' ? (
            <rect x="8" y="18" width="32" height="12" rx="4" fill={item.previewColor} stroke={item.accentColor} strokeWidth="2" />
          ) : item.id === 'acc-designer-bag' ? (
            <>
              <path d="M17 18C17 12 31 12 31 18" stroke={item.accentColor} strokeWidth="2.5" />
              <rect x="12" y="18" width="24" height="19" rx="4" fill={item.previewColor} stroke={item.accentColor} strokeWidth="2" />
            </>
          ) : (
            <path d="M24 10L38 24L24 38L10 24L24 10Z" fill={item.previewColor} stroke={item.accentColor} strokeWidth="2" />
          )}
        </svg>
      );
    case 'background':
    default:
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10" fill="none" aria-hidden="true">
          <rect x="7" y="9" width="34" height="30" rx="5" fill={item.previewColor} stroke={item.accentColor} strokeWidth="2" />
          <circle cx="17" cy="18" r="3.5" fill={item.accentColor} />
          <path d="M9 34L20 23L28 30L34 25L39 34H9Z" fill={item.accentColor} fillOpacity="0.65" />
        </svg>
      );
  }
};

function buildRunwayDoll3D(outfit: {
  hair: WardrobeItem;
  top: WardrobeItem;
  bottom: WardrobeItem;
  shoes: WardrobeItem;
  accessory: WardrobeItem;
}): THREE.Group {
  const doll = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfdba74, roughness: 0.55, metalness: 0.05 });

  // Head & Neck
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 18), skinMat);
  head.position.y = 2.08;
  head.castShadow = true;
  doll.add(head);

  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 });
  [-0.08, 0.08].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), eyeMat);
    eye.position.set(ex, 2.09, 0.21);
    doll.add(eye);
  });

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.16, 12), skinMat);
  neck.position.y = 1.82;
  doll.add(neck);

  // Hair styling
  const hairMat = new THREE.MeshStandardMaterial({
    color: outfit.hair.previewColor,
    roughness: 0.35,
    metalness: 0.2,
  });
  const accentHairMat = new THREE.MeshStandardMaterial({
    color: outfit.hair.accentColor,
    emissive: outfit.hair.accentColor,
    emissiveIntensity: 0.22,
    roughness: 0.3,
  });
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.265, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
  hairCap.position.set(0, 2.1, -0.02);
  hairCap.castShadow = true;
  doll.add(hairCap);

  if (outfit.hair.id === 'hair-glam-waves' || outfit.hair.id === 'hair-beach-curls') {
    const waves = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.32, 0.62, 16), hairMat);
    waves.position.set(0, 1.82, -0.09);
    doll.add(waves);
  } else if (outfit.hair.id === 'hair-punk-spikes') {
    [-0.24, 0.24].forEach((bx) => {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 14), hairMat);
      bun.position.set(bx, 2.28, -0.02);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 8, 18), accentHairMat);
      ring.position.set(bx, 2.28, -0.02);
      doll.add(bun, ring);
    });
  } else if (outfit.hair.id === 'hair-chic-beret') {
    const beret = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.1, 18), accentHairMat);
    beret.position.set(0.05, 2.33, -0.01);
    beret.rotation.z = -0.25;
    doll.add(beret);
  } else if (outfit.hair.id === 'hair-royal-updo') {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 14), hairMat);
    bun.position.set(0, 2.36, -0.04);
    doll.add(bun);
  } else {
    const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.26, 0.3, 16), hairMat);
    bob.position.set(0, 1.95, -0.05);
    doll.add(bob);
  }

  // Top / Bodice
  const topMat = new THREE.MeshStandardMaterial({
    color: outfit.top.previewColor,
    roughness: 0.35,
    metalness: 0.25,
  });
  const topAccentMat = new THREE.MeshStandardMaterial({
    color: outfit.top.accentColor,
    emissive: outfit.top.accentColor,
    emissiveIntensity: 0.25,
    roughness: 0.25,
    metalness: 0.5,
  });
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.58, 16), topMat);
  torso.position.y = 1.46;
  torso.castShadow = true;
  doll.add(torso);

  const beltTrim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.028, 8, 24), topAccentMat);
  beltTrim.rotation.x = Math.PI / 2;
  beltTrim.position.y = 1.18;
  doll.add(beltTrim);

  // Arms
  [-1, 1].forEach((side) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.27, 1.66, 0);
    arm.rotation.z = side * 0.22;
    const sleeve = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), topMat);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.54, 10), skinMat);
    upper.position.y = -0.26;
    upper.castShadow = true;
    arm.add(sleeve, upper);
    doll.add(arm);
  });

  // Legs
  [-0.1, 0.1].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.052, 0.95, 12), skinMat);
    leg.position.set(lx, 0.62, 0);
    leg.castShadow = true;
    doll.add(leg);
  });

  // Bottoms / Skirts / Trousers
  const botMat = new THREE.MeshStandardMaterial({
    color: outfit.bottom.previewColor,
    roughness: 0.35,
    metalness: 0.25,
  });
  const botAccentMat = new THREE.MeshStandardMaterial({
    color: outfit.bottom.accentColor,
    roughness: 0.3,
    metalness: 0.45,
  });

  const isTrousers = outfit.bottom.id.includes('cargo') || outfit.bottom.id.includes('trousers');
  const isLongSkirt = outfit.bottom.id.includes('mer') || outfit.bottom.id.includes('ballroom');

  if (isTrousers) {
    const hip = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.2, 16), botMat);
    hip.position.y = 1.09;
    doll.add(hip);
    [-0.1, 0.1].forEach((lx) => {
      const pant = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.082, 0.88, 12), botMat);
      pant.position.set(lx, 0.64, 0);
      pant.castShadow = true;
      doll.add(pant);
    });
  } else if (isLongSkirt) {
    const gown = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.56, 1.05, 24), botMat);
    gown.position.y = 0.66;
    gown.castShadow = true;
    const hem = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.032, 10, 28), botAccentMat);
    hem.rotation.x = Math.PI / 2;
    hem.position.y = 0.15;
    doll.add(gown, hem);
  } else {
    const mini = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.33, 0.46, 20), botMat);
    mini.position.y = 0.94;
    mini.castShadow = true;
    const hem = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 8, 24), botAccentMat);
    hem.rotation.x = Math.PI / 2;
    hem.position.y = 0.72;
    doll.add(mini, hem);
  }

  // Shoes
  const shoeMat = new THREE.MeshStandardMaterial({
    color: outfit.shoes.previewColor,
    roughness: 0.25,
    metalness: 0.45,
  });
  [-0.1, 0.1].forEach((sx) => {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.22), shoeMat);
    foot.position.set(sx, 0.12, 0.04);
    foot.castShadow = true;
    doll.add(foot);
  });

  // Accessories
  const accMat = new THREE.MeshStandardMaterial({
    color: outfit.accessory.previewColor,
    emissive: outfit.accessory.accentColor,
    emissiveIntensity: 0.35,
    roughness: 0.2,
    metalness: 0.75,
  });
  if (outfit.accessory.id === 'acc-tiara') {
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.18, 6), accMat);
    crown.position.set(0, 2.38, 0.02);
    doll.add(crown);
  } else if (outfit.accessory.id === 'acc-cyber-visor' || outfit.accessory.id === 'acc-beach-shades') {
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.09, 0.12), accMat);
    visor.position.set(0, 2.1, 0.22);
    doll.add(visor);
  } else if (outfit.accessory.id === 'acc-diamond-choker') {
    const choker = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 8, 20), accMat);
    choker.rotation.x = Math.PI / 2;
    choker.position.y = 1.79;
    doll.add(choker);
  } else if (outfit.accessory.id === 'acc-designer-bag') {
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.1), accMat);
    bag.position.set(0.42, 1.04, 0.04);
    doll.add(bag);
  }

  return doll;
}

export const DressUpGame: React.FC = () => {
  const { recordScore, addToast, unlockAchievement } = useGame();

  const [currentThemeIndex, setCurrentThemeIndex] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState<WardrobeCategory>('top');
  const [selectedHair, setSelectedHair] = useState<WardrobeItem>(WARDROBE_ITEMS[0]);
  const [selectedTop, setSelectedTop] = useState<WardrobeItem>(WARDROBE_ITEMS[6]);
  const [selectedBottom, setSelectedBottom] = useState<WardrobeItem>(WARDROBE_ITEMS[12]);
  const [selectedShoes, setSelectedShoes] = useState<WardrobeItem>(WARDROBE_ITEMS[18]);
  const [selectedAccessory, setSelectedAccessory] = useState<WardrobeItem>(WARDROBE_ITEMS[23]);
  const [selectedBg, setSelectedBg] = useState<WardrobeItem>(WARDROBE_ITEMS[28]);

  const [evaluation, setEvaluation] = useState<{
    score: number;
    badge: string;
    critique: string;
    judgeName: string;
  } | null>(null);

  const [savedLooks, setSavedLooks] = useState<number>(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const syncRunwayRef = useRef<((outfit: {
    hair: WardrobeItem;
    top: WardrobeItem;
    bottom: WardrobeItem;
    shoes: WardrobeItem;
    accessory: WardrobeItem;
    bg: WardrobeItem;
  }) => void) | null>(null);
  const burstsRef = useRef<BurstSystem | null>(null);

  const currentTheme = THEMES[currentThemeIndex];

  useEffect(() => {
    if (!containerRef.current) return;

    const stage = createGameStage(containerRef.current, {
      background: 0x160a24,
      fogDensity: 0.04,
      cameraPos: [0, 1.85, 4.1],
      fov: 40,
      orbitControls: true,
      lookAt: [0, 1.25, 0],
      orbitMinDistance: 2.6,
      orbitMaxDistance: 6.8,
      orbitMaxPolarAngle: Math.PI / 2 + 0.05,
    });

    // Illuminated Catwalk Turntable
    const podiumMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.25, metalness: 0.65 });
    const podium = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.5, 0.24, 32), podiumMat);
    podium.position.y = -0.12;
    podium.receiveShadow = true;
    stage.scene.add(podium);

    const glowRingMat = new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      emissive: 0xec4899,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });
    const glowRing = new THREE.Mesh(new THREE.TorusGeometry(1.34, 0.045, 10, 36), glowRingMat);
    glowRing.rotation.x = Math.PI / 2;
    glowRing.position.y = 0.01;
    stage.scene.add(glowRing);

    const dollSlot = new THREE.Group();
    stage.scene.add(dollSlot);

    const scenicSlot = new THREE.Group();
    stage.scene.add(scenicSlot);

    const bursts = new BurstSystem(stage.scene);
    burstsRef.current = bursts;

    syncRunwayRef.current = (outfit) => {
      while (dollSlot.children.length > 0) {
        const c = dollSlot.children[0];
        dollSlot.remove(c);
        disposeObject3D(c);
      }
      while (scenicSlot.children.length > 0) {
        const c = scenicSlot.children[0];
        scenicSlot.remove(c);
        disposeObject3D(c);
      }

      const bgColor = new THREE.Color(outfit.bg.previewColor).lerp(new THREE.Color(0x09090b), 0.55);
      stage.scene.background = bgColor;
      stage.scene.fog = new THREE.FogExp2(bgColor.getHex(), 0.045);
      glowRingMat.color.set(outfit.bg.accentColor);
      glowRingMat.emissive.set(outfit.bg.accentColor);

      // Scenic 3D backdrop props
      if (outfit.bg.id === 'bg-red-carpet') {
        const carpet = new THREE.Mesh(
          new THREE.BoxGeometry(1.8, 0.04, 6),
          new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.8 })
        );
        carpet.position.set(0, -0.21, 1);
        scenicSlot.add(carpet);
        [-1.3, 1.3].forEach((px) => {
          const post = new THREE.Mesh(
            new THREE.CylinderGeometry(0.05, 0.06, 1.1, 12),
            new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.8, roughness: 0.2 })
          );
          post.position.set(px, 0.35, -1.4);
          scenicSlot.add(post);
        });
      } else if (outfit.bg.id === 'bg-cyber-city') {
        [-1.6, 1.6].forEach((px, idx) => {
          const pillar = new THREE.Mesh(
            new THREE.BoxGeometry(0.45, 3.2, 0.45),
            new THREE.MeshStandardMaterial({
              color: 0x1e1b4b,
              emissive: idx === 0 ? 0x22d3ee : 0xec4899,
              emissiveIntensity: 0.35,
            })
          );
          pillar.position.set(px, 1.4, -1.8);
          scenicSlot.add(pillar);
        });
      } else if (outfit.bg.id === 'bg-royal-palace') {
        const arch = new THREE.Mesh(
          new THREE.TorusGeometry(1.75, 0.1, 10, 32, Math.PI),
          new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.75, roughness: 0.25 })
        );
        arch.position.set(0, 1.4, -1.7);
        scenicSlot.add(arch);
      } else if (outfit.bg.id === 'bg-golden-beach') {
        const sun = new THREE.Mesh(
          new THREE.SphereGeometry(0.65, 20, 20),
          new THREE.MeshStandardMaterial({ color: 0xfdba74, emissive: 0xf97316, emissiveIntensity: 0.8 })
        );
        sun.position.set(1.3, 2.2, -2.5);
        scenicSlot.add(sun);
      } else {
        // Paris Eiffel silhouette
        const tower = new THREE.Mesh(
          new THREE.ConeGeometry(0.6, 2.9, 4),
          new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6, roughness: 0.35, wireframe: true })
        );
        tower.position.set(1.2, 1.3, -2.2);
        scenicSlot.add(tower);
      }

      dollSlot.add(buildRunwayDoll3D(outfit));
    };

    stage.setOnFrame((dt) => {
      dollSlot.rotation.y += dt * 0.45;
      bursts.update(dt);
    });

    return () => {
      stage.dispose();
    };
  }, []);

  useEffect(() => {
    syncRunwayRef.current?.({
      hair: selectedHair,
      top: selectedTop,
      bottom: selectedBottom,
      shoes: selectedShoes,
      accessory: selectedAccessory,
      bg: selectedBg,
    });
  }, [selectedHair, selectedTop, selectedBottom, selectedShoes, selectedAccessory, selectedBg]);

  const handleSelectItem = (item: WardrobeItem) => {
    soundManager.playClick();
    setEvaluation(null);
    switch (item.category) {
      case 'hair': setSelectedHair(item); break;
      case 'top': setSelectedTop(item); break;
      case 'bottom': setSelectedBottom(item); break;
      case 'shoes': setSelectedShoes(item); break;
      case 'accessory': setSelectedAccessory(item); break;
      case 'background': setSelectedBg(item); break;
    }
  };

  const handleRandomize = () => {
    soundManager.playClick();
    setEvaluation(null);
    const pick = (cat: WardrobeCategory) => {
      const list = WARDROBE_ITEMS.filter((i) => i.category === cat);
      return list[Math.floor(Math.random() * list.length)];
    };
    setSelectedHair(pick('hair'));
    setSelectedTop(pick('top'));
    setSelectedBottom(pick('bottom'));
    setSelectedShoes(pick('shoes'));
    setSelectedAccessory(pick('accessory'));
    setSelectedBg(pick('background'));
    burstsRef.current?.emit(new THREE.Vector3(0, 1.4, 0), 0xf472b6, 20, 4);
  };

  const handleJudgeOutfit = () => {
    soundManager.playLevelUp();
    burstsRef.current?.emit(new THREE.Vector3(0, 1.6, 0), 0xfacc15, 32, 5.5);

    const currentItems = [selectedHair, selectedTop, selectedBottom, selectedShoes, selectedAccessory, selectedBg];
    let tagMatches = 0;
    let totalTags = 0;

    currentItems.forEach((item) => {
      item.styleTags.forEach((tag) => {
        totalTags++;
        if (currentTheme.targetTags.includes(tag)) {
          tagMatches += 2;
        }
      });
    });

    const baseScore = 65;
    const matchBonus = Math.min(35, Math.round((tagMatches / Math.max(1, totalTags)) * 40));
    const finalScore = Math.min(100, baseScore + matchBonus);

    let badge = 'Chic Contender';
    let critique = 'A lovely effort! A few complementary accessories could elevate this even higher.';
    let judgeName = 'Coco Dubois';

    if (finalScore >= 95) {
      badge = 'ICONIC 10/10 RUNWAY PERFECTION';
      critique = 'Stop the press! This ensemble captured the theme flawlessly with immaculate color synergy and bold couture flair!';
      judgeName = 'Anna Vogue';
    } else if (finalScore >= 85) {
      badge = 'Haute Couture Masterpiece';
      critique = 'Sensational taste! The silhouette flows elegantly with the setting and brings radiant confidence.';
      judgeName = 'Marc Fontaine';
    } else if (finalScore >= 75) {
      badge = 'Trendy Trendsetter';
      critique = 'Great personality and vibrant energy! Strong matching pieces that turn heads on the runway.';
      judgeName = 'Gigi Sterling';
    }

    setEvaluation({
      score: finalScore,
      badge,
      critique,
      judgeName,
    });

    const cashWon = finalScore >= 90 ? 0.65 : finalScore >= 80 ? 0.45 : 0.25;
    const xpWon = finalScore * 10;

    recordScore('dress-up-star', finalScore);
    unlockAchievement('fashion-runway-debut');
    if (finalScore >= 90) unlockAchievement('fashion-haute-couture');
    if (finalScore === 100) unlockAchievement('fashion-perfectionist');

    addToast({
      type: 'cash_reward',
      title: `${badge}!`,
      subtitle: `${critique.slice(0, 55)}...`,
      cash: cashWon,
      xp: xpWon,
    });
  };

  const handleSaveLook = () => {
    soundManager.playCashChime();
    setSavedLooks((prev) => prev + 1);
    burstsRef.current?.emit(new THREE.Vector3(0, 1.5, 0), 0x38bdf8, 18, 4);
    addToast({
      type: 'quest',
      title: 'Snapshot Saved to Lookbook!',
      subtitle: `Look #${savedLooks + 1} preserved in your runway portfolio.`,
    });
  };

  const categoryItems = WARDROBE_ITEMS.filter((item) => item.category === selectedCategory);

  const getSelectedItemForCategory = (cat: WardrobeCategory) => {
    switch (cat) {
      case 'hair': return selectedHair;
      case 'top': return selectedTop;
      case 'bottom': return selectedBottom;
      case 'shoes': return selectedShoes;
      case 'accessory': return selectedAccessory;
      case 'background': return selectedBg;
    }
  };

  const categories: Array<{ id: WardrobeCategory; label: string; Icon: React.FC<{ className?: string }> }> = [
    { id: 'top', label: 'Tops & Gowns', Icon: Shirt },
    { id: 'bottom', label: 'Bottoms', Icon: Sparkles },
    { id: 'hair', label: 'Hairstyles', Icon: Scissors },
    { id: 'shoes', label: 'Shoes', Icon: Footprints },
    { id: 'accessory', label: 'Accessories', Icon: Gem },
    { id: 'background', label: 'Scenes', Icon: ImageIcon },
  ];

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col gap-4 text-white select-none">
      {/* Theme Selector Bar */}
      <div className="bg-gradient-to-r from-pink-950/70 via-[#181818] to-purple-950/70 border border-pink-500/30 rounded-2xl p-3 shadow-lg">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="text-[10px] font-black uppercase tracking-wider text-pink-400 flex items-center gap-1">
            <Sparkles className="w-3 h-3" /> 3D Fashion Runway Challenge
          </span>
          <span className="text-xs text-neutral-400 font-mono">Theme {currentThemeIndex + 1} of {THEMES.length}</span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-black text-white font-display flex items-center gap-2">
              {currentTheme.name}
            </h3>
            <p className="text-xs text-neutral-300 line-clamp-1">{currentTheme.description}</p>
          </div>

          <button
            onClick={() => {
              soundManager.playClick();
              setCurrentThemeIndex((prev) => (prev + 1) % THEMES.length);
              setEvaluation(null);
            }}
            className="px-3 py-1.5 rounded-xl bg-pink-500/20 hover:bg-pink-500/30 border border-pink-500/40 text-pink-200 text-xs font-bold transition-all shrink-0 active:scale-95"
          >
            Next Theme
          </button>
        </div>
      </div>

      {/* Main Studio View */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        {/* Left: 3D Runway Catwalk Viewport */}
        <div className="md:col-span-5 flex flex-col items-center">
          <div className="w-full h-80 sm:h-96 rounded-3xl border-2 border-pink-500/40 relative overflow-hidden bg-[#12081c] shadow-2xl">
            <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

            <div className="absolute top-3 right-3 z-10 pointer-events-none">
              <span className="px-2 py-0.5 rounded-md bg-black/75 border border-white/15 text-[10px] text-pink-200 font-mono">
                {selectedBg.name}
              </span>
            </div>

            <div className="absolute inset-x-3 bottom-3 flex items-center justify-between pt-2 text-xs z-10">
              <button
                onClick={handleRandomize}
                className="flex items-center gap-1 text-[11px] font-bold text-neutral-200 hover:text-white bg-neutral-900/90 hover:bg-neutral-800 px-2.5 py-1.5 rounded-lg border border-white/15"
              >
                <Wand2 className="w-3 h-3 text-pink-400" /> Surprise
              </button>

              <button
                onClick={handleSaveLook}
                className="flex items-center gap-1 text-[11px] font-bold text-pink-200 hover:text-white bg-pink-950/90 hover:bg-pink-900 px-2.5 py-1.5 rounded-lg border border-pink-500/40"
              >
                <Camera className="w-3 h-3" /> Snapshot
              </button>
            </div>
          </div>
          <span className="text-[10px] text-neutral-400 mt-1.5">Drag to rotate your 3D model</span>
        </div>

        {/* Right: Wardrobe Rack */}
        <div className="md:col-span-7 flex flex-col justify-between bg-[#181818] border border-neutral-800 rounded-3xl p-4 shadow-xl">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-neutral-800 scrollbar-none">
            {categories.map(({ id, label, Icon }) => (
              <button
                key={id}
                onClick={() => {
                  soundManager.playClick();
                  setSelectedCategory(id);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition-all ${
                  selectedCategory === id
                    ? 'bg-pink-600 text-white shadow-md shadow-pink-600/30'
                    : 'bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-white border border-neutral-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 py-3 max-h-56 overflow-y-auto">
            {categoryItems.map((item) => {
              const isSelected = getSelectedItemForCategory(selectedCategory).id === item.id;
              const matchesTheme = item.styleTags.some((t) => currentTheme.targetTags.includes(t));

              return (
                <button
                  key={item.id}
                  onClick={() => handleSelectItem(item)}
                  className={`relative p-2.5 rounded-2xl border text-left flex flex-col items-center justify-between transition-all group ${
                    isSelected
                      ? 'bg-gradient-to-b from-pink-950/80 to-neutral-900 border-pink-500 ring-2 ring-pink-500/20'
                      : 'bg-neutral-900/90 hover:bg-neutral-800/90 border-neutral-800 hover:border-neutral-700'
                  }`}
                >
                  {matchesTheme && (
                    <span className="text-[9px] text-pink-300 font-bold flex items-center gap-0.5 self-end mb-0.5">
                      <Star className="w-2.5 h-2.5 fill-pink-400 text-pink-400" /> Match
                    </span>
                  )}

                  <div className="my-1 group-hover:scale-110 transition-transform">
                    <WardrobeItemSwatch item={item} />
                  </div>

                  <div className="w-full text-center mt-1">
                    <span className="text-xs font-bold text-white block truncate">{item.name}</span>
                    <span className="text-[10px] text-neutral-400 block truncate">{item.vibe}</span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="pt-3 border-t border-neutral-800 flex items-center justify-between gap-3">
            <div className="text-left text-xs">
              <span className="text-neutral-400 block text-[11px]">Selected Look</span>
              <span className="font-bold text-pink-300 truncate max-w-[170px] sm:max-w-xs block">
                {selectedTop.name} & {selectedBottom.name}
              </span>
            </div>

            <button
              onClick={handleJudgeOutfit}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-pink-600 via-rose-500 to-amber-500 hover:from-pink-500 hover:to-amber-400 text-white font-black text-xs sm:text-sm flex items-center gap-2 shadow-lg shadow-pink-600/30 active:scale-95 transition-all shrink-0"
            >
              <Trophy className="w-4 h-4" /> Rate My Outfit!
            </button>
          </div>
        </div>
      </div>

      {/* Runway Critique & Fashion Judge Scorecard */}
      {evaluation && (
        <div className="bg-gradient-to-r from-neutral-900 via-pink-950/40 to-neutral-900 border-2 border-pink-500/40 rounded-3xl p-4 sm:p-5 shadow-2xl">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-2xl bg-pink-500/20 border border-pink-500/40 flex items-center justify-center shrink-0">
                {evaluation.score >= 90 ? (
                  <Crown className="w-7 h-7 text-amber-400" />
                ) : (
                  <Award className="w-7 h-7 text-pink-300" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2 text-[10px] uppercase font-bold tracking-wider text-pink-400 font-mono">
                  <span>Runway Judge {evaluation.judgeName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-300">Verified Critique</span>
                </div>
                <h4 className="text-sm sm:text-base font-black text-white font-display mt-0.5">
                  {evaluation.badge}
                </h4>
                <p className="text-xs text-neutral-300 mt-1 max-w-md">"{evaluation.critique}"</p>
              </div>
            </div>

            <div className="text-center sm:text-right shrink-0 bg-black/40 px-4 py-2.5 rounded-2xl border border-pink-500/30">
              <span className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider block">Style Score</span>
              <div className="text-3xl font-black text-pink-400 font-mono tabular-nums">
                {evaluation.score}<span className="text-lg text-neutral-500">/100</span>
              </div>
              <span className="text-[11px] font-bold text-emerald-400 font-mono">
                +${(evaluation.score >= 90 ? 0.65 : evaluation.score >= 80 ? 0.45 : 0.25).toFixed(2)} Cash Bonus
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
