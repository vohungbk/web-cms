import * as migration_20261023_090729_initial from './20261023_090729_initial'

export const migrations = [
  {
    up: migration_20261023_090729_initial.up,
    down: migration_20261023_090729_initial.down,
    name: '20261023_090729_initial',
  },
]
