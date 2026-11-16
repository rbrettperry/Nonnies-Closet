import heroAntiqueParlor from '../assets/images/hero_antique_heirloom_1794692357981.jpg';
import stepOwnerUploads from '../assets/images/cartoon_step_upload_1794852306382.jpg';
import stepFamilyBrowses from '../assets/images/cartoon_step_browse_1794852308619.jpg';
import stepClaimPiece from '../assets/images/cartoon_step_claim_1794852307354.jpg';
import stepPersonalSpace from '../assets/images/cartoon_step_space_1794852309778.jpg';

export const HERO_PARLOR_IMAGE = heroAntiqueParlor;

export const HOW_IT_WORKS_IMAGES = {
  upload: stepOwnerUploads,
  browse: stepFamilyBrowses,
  claim: stepClaimPiece,
  space: stepPersonalSpace,
} as const;
