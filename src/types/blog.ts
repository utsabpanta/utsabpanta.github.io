export interface PostMeta {
  slug: string;
  title: string;
  excerpt: string;
  /** YYYY-MM-DD */
  date: string;
  readTime: number;
  words: number;
  tags: string[];
  published: boolean;
  coverImage?: string;
}
