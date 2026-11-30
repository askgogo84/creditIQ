import { notFound, permanentRedirect } from 'next/navigation'
import { compareHref } from '@/lib/catalogue-routes'
import { findPublicCard, getPublicCatalogue } from '@/lib/public-catalogue'

export default async function ComparePreset({ params }: { params: { slug: string } }) {
  const names = params.slug.split('-vs-')
  if (names.length !== 2) notFound()
  const cards = await getPublicCatalogue()
  const first = findPublicCard(cards, names[0])
  const second = findPublicCard(cards, names[1])
  if (!first || !second || first.slug === second.slug) notFound()
  permanentRedirect(compareHref([first.slug, second.slug]))
}
