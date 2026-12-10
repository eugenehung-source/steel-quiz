import { UNITS } from './units.js'

const parts = await Promise.all(
  UNITS.map((u) =>
    import(`./q-${u.slug}.js`)
      .then((m) => m.default ?? m.QUESTIONS ?? Object.values(m).find(Array.isArray) ?? [])
      .catch(() => []),
  ),
)

export const BANK = parts.flat()
