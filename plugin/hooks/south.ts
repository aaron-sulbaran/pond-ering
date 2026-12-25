// South of the equator December is summer, and the moon stands the other way up. The time zone's name says where that is. Near the
// equator either will do, so only places that have seasons are listed. Nothing of this leaves the mod but the turned day and moon.
const SOUTH = new RegExp(
  '^(Australia|Antarctica|America/Argentina)/|^America/(Asuncion|Buenos_Aires|Campo_Grande|Catamarca|Cordoba|Coyhaique|Cuiaba|Jujuy|La_Paz|Lima|Mendoza|Montevideo|Punta_Arenas|Santiago|Sao_Paulo)$|' +
    '^Africa/(Blantyre|Gaborone|Harare|Johannesburg|Lusaka|Maputo|Maseru|Mbabane|Windhoek)$|^Atlantic/(South_Georgia|Stanley)$|' +
    '^Indian/(Antananarivo|Mauritius|Reunion)$|^Pacific/(Auckland|Chatham|Easter|Fiji|Norfolk|Noumea|Rarotonga|Tongatapu)$|^(NZ|Chile)',
)

/** Whether that time zone is in the south. Without its name, clocks that go forward for January say so too. */
export const isSouth = (zone: string | undefined, year: number): boolean =>
  zone === undefined ? new Date(year, 0, 1).getTimezoneOffset() < new Date(year, 6, 1).getTimezoneOffset() : SOUTH.test(zone)

export const zoneHere = (): string | undefined => {
  try {
    return new Intl.DateTimeFormat().resolvedOptions().timeZone
  } catch {
    return undefined
  }
}

/** The same day half a year on, so that June brings the snow. The last days of a longer month share its last one. */
export const turned = (now: Date): Date => {
  const month = (now.getMonth() + 6) % 12
  const last = new Date(now.getFullYear(), month + 1, 0).getDate()

  return new Date(now.getFullYear(), month, Math.min(now.getDate(), last), 12)
}
