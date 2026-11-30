import { POSTS_A } from './posts-a'
import { POSTS_B } from './posts-b'
import type { PostSeed } from './posts-types'

export const POSTS: PostSeed[] = [...POSTS_A, ...POSTS_B]
export type { PostSeed }
