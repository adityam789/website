/** Blog topics, in filter order. A post can have more than one. Pure module (no fs), safe in client code. */
export const TOPICS = ['SWE', 'AI/ML', 'Finance', 'Life'] as const;
export type Topic = (typeof TOPICS)[number];
