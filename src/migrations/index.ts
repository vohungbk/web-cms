import * as migration_20261023_090729_initial from './20261023_090729_initial';
import * as migration_20261027_032553_list_pages from './20261027_032553_list_pages';
import * as migration_20261123_063027_browse_media from './20261123_063027_browse_media';
import * as migration_20261123_074524_edit_alt_text_and_caption from './20261123_074524_edit_alt_text_and_caption';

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
    name: '20261123_074524_edit_alt_text_and_caption'
  },
];
