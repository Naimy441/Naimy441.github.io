export interface SearchIndex {
  dishes: { name: string; spot: string; slug: string; calories: string | number | null }[];
  spots: { name: string; slug: string; building: string | null; count: number }[];
  events: { id: string; title: string; when: string; location: string }[];
}
