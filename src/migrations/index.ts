import * as migration_20261023_090729_initial from './20261023_090729_initial';
import * as migration_20261027_032553_list_pages from './20261027_032553_list_pages';
import * as migration_20261123_063027_browse_media from './20261123_063027_browse_media';
import * as migration_20261123_074524_edit_alt_text_and_caption from './20261123_074524_edit_alt_text_and_caption';
import * as migration_20261123_085153_pick_media_in_content from './20261123_085153_pick_media_in_content';
import * as migration_20261123_091116_site_settings from './20261123_091116_site_settings';
import * as migration_20261123_092935_contact_and_footer from './20261123_092935_contact_and_footer';
import * as migration_20261123_094052_social_links_and_default_seo from './20261123_094052_social_links_and_default_seo';
import * as migration_20261123_130600_seo_title_description_canonical from './20261123_130600_seo_title_description_canonical';
import * as migration_20261123_131542_seo_image from './20261123_131542_seo_image';
import * as migration_20261123_134615_services from './20261123_134615_services';
import * as migration_20261123_143921_services_image from './20261123_143921_services_image';
import * as migration_20261123_144758_add_posts from './20261123_144758_add_posts';
import * as migration_20261123_151444_add_page_blocks from './20261123_151444_add_page_blocks';
import * as migration_20261124_030802_add_hero_text_image_block_fields from './20261124_030802_add_hero_text_image_block_fields';
import * as migration_20261124_035346_add_services_posts_cta_testimonials_fields from './20261124_035346_add_services_posts_cta_testimonials_fields';
import * as migration_20261124_042527_add_categories from './20261124_042527_add_categories';
import * as migration_20261124_044046_assign_categories_to_posts from './20261124_044046_assign_categories_to_posts';
import * as migration_20261124_131842_add_hero_default_cta from './20261124_131842_add_hero_default_cta';
import * as migration_20261125_035156_add_post_seo from './20261125_035156_add_post_seo';
import * as migration_20261125_041514_add_contact_rate_limits from './20261125_041514_add_contact_rate_limits';
import * as migration_20261125_065240_add_contact_submissions from './20261125_065240_add_contact_submissions';
import * as migration_20261130_073326_post_seo_canonical_url from './20261130_073326_post_seo_canonical_url';
import * as migration_20261130_102229_add_user_role from './20261130_102229_add_user_role';
import * as migration_20261130_120605_remove_user_role_default from './20261130_120605_remove_user_role_default';
import * as migration_20261130_122049_add_site_sections from './20261130_122049_add_site_sections';
import * as migration_20261130_134836_add_projects from './20261130_134836_add_projects';
import * as migration_20261130_141443_add_profile_blocks from './20261130_141443_add_profile_blocks';
import * as migration_20261130_143252_add_testimonial_photo_and_contact_cta from './20261130_143252_add_testimonial_photo_and_contact_cta';
import * as migration_20261130_160953_media_storage_fields from './20261130_160953_media_storage_fields';

export const migrations = [
  {
    up: migration_20261023_090729_initial.up,
    down: migration_20261023_090729_initial.down,
    name: '20261023_090729_initial',
  },
  {
    up: migration_20261027_032553_list_pages.up,
    down: migration_20261027_032553_list_pages.down,
    name: '20261027_032553_list_pages',
  },
  {
    up: migration_20261123_063027_browse_media.up,
    down: migration_20261123_063027_browse_media.down,
    name: '20261123_063027_browse_media',
  },
  {
    up: migration_20261123_074524_edit_alt_text_and_caption.up,
    down: migration_20261123_074524_edit_alt_text_and_caption.down,
    name: '20261123_074524_edit_alt_text_and_caption',
  },
  {
    up: migration_20261123_085153_pick_media_in_content.up,
    down: migration_20261123_085153_pick_media_in_content.down,
    name: '20261123_085153_pick_media_in_content',
  },
  {
    up: migration_20261123_091116_site_settings.up,
    down: migration_20261123_091116_site_settings.down,
    name: '20261123_091116_site_settings',
  },
  {
    up: migration_20261123_092935_contact_and_footer.up,
    down: migration_20261123_092935_contact_and_footer.down,
    name: '20261123_092935_contact_and_footer',
  },
  {
    up: migration_20261123_094052_social_links_and_default_seo.up,
    down: migration_20261123_094052_social_links_and_default_seo.down,
    name: '20261123_094052_social_links_and_default_seo',
  },
  {
    up: migration_20261123_130600_seo_title_description_canonical.up,
    down: migration_20261123_130600_seo_title_description_canonical.down,
    name: '20261123_130600_seo_title_description_canonical',
  },
  {
    up: migration_20261123_131542_seo_image.up,
    down: migration_20261123_131542_seo_image.down,
    name: '20261123_131542_seo_image',
  },
  {
    up: migration_20261123_134615_services.up,
    down: migration_20261123_134615_services.down,
    name: '20261123_134615_services',
  },
  {
    up: migration_20261123_143921_services_image.up,
    down: migration_20261123_143921_services_image.down,
    name: '20261123_143921_services_image',
  },
  {
    up: migration_20261123_144758_add_posts.up,
    down: migration_20261123_144758_add_posts.down,
    name: '20261123_144758_add_posts',
  },
  {
    up: migration_20261123_151444_add_page_blocks.up,
    down: migration_20261123_151444_add_page_blocks.down,
    name: '20261123_151444_add_page_blocks',
  },
  {
    up: migration_20261124_030802_add_hero_text_image_block_fields.up,
    down: migration_20261124_030802_add_hero_text_image_block_fields.down,
    name: '20261124_030802_add_hero_text_image_block_fields',
  },
  {
    up: migration_20261124_035346_add_services_posts_cta_testimonials_fields.up,
    down: migration_20261124_035346_add_services_posts_cta_testimonials_fields.down,
    name: '20261124_035346_add_services_posts_cta_testimonials_fields',
  },
  {
    up: migration_20261124_042527_add_categories.up,
    down: migration_20261124_042527_add_categories.down,
    name: '20261124_042527_add_categories',
  },
  {
    up: migration_20261124_044046_assign_categories_to_posts.up,
    down: migration_20261124_044046_assign_categories_to_posts.down,
    name: '20261124_044046_assign_categories_to_posts',
  },
  {
    up: migration_20261124_131842_add_hero_default_cta.up,
    down: migration_20261124_131842_add_hero_default_cta.down,
    name: '20261124_131842_add_hero_default_cta',
  },
  {
    up: migration_20261125_035156_add_post_seo.up,
    down: migration_20261125_035156_add_post_seo.down,
    name: '20261125_035156_add_post_seo',
  },
  {
    up: migration_20261125_041514_add_contact_rate_limits.up,
    down: migration_20261125_041514_add_contact_rate_limits.down,
    name: '20261125_041514_add_contact_rate_limits',
  },
  {
    up: migration_20261125_065240_add_contact_submissions.up,
    down: migration_20261125_065240_add_contact_submissions.down,
    name: '20261125_065240_add_contact_submissions',
  },
  {
    up: migration_20261130_073326_post_seo_canonical_url.up,
    down: migration_20261130_073326_post_seo_canonical_url.down,
    name: '20261130_073326_post_seo_canonical_url',
  },
  {
    up: migration_20261130_102229_add_user_role.up,
    down: migration_20261130_102229_add_user_role.down,
    name: '20261130_102229_add_user_role',
  },
  {
    up: migration_20261130_120605_remove_user_role_default.up,
    down: migration_20261130_120605_remove_user_role_default.down,
    name: '20261130_120605_remove_user_role_default',
  },
  {
    up: migration_20261130_122049_add_site_sections.up,
    down: migration_20261130_122049_add_site_sections.down,
    name: '20261130_122049_add_site_sections',
  },
  {
    up: migration_20261130_134836_add_projects.up,
    down: migration_20261130_134836_add_projects.down,
    name: '20261130_134836_add_projects',
  },
  {
    up: migration_20261130_141443_add_profile_blocks.up,
    down: migration_20261130_141443_add_profile_blocks.down,
    name: '20261130_141443_add_profile_blocks',
  },
  {
    up: migration_20261130_143252_add_testimonial_photo_and_contact_cta.up,
    down: migration_20261130_143252_add_testimonial_photo_and_contact_cta.down,
    name: '20261130_143252_add_testimonial_photo_and_contact_cta',
  },
  {
    up: migration_20261130_160953_media_storage_fields.up,
    down: migration_20261130_160953_media_storage_fields.down,
    name: '20261130_160953_media_storage_fields'
  },
];
