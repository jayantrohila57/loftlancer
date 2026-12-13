import enIn from "./messages/studio.en-in.json"
import enUs from "./messages/studio.en-us.json"
import esEs from "./messages/studio.es-es.json"

export async function getStudioCachedMessages(locale: string) {
  switch (locale) {
    case "en-us":
      return enUs
    case "en-in":
      return enIn
    case "es-es":
      return esEs
    default:
      throw new Error(`Unsupported locale: ${locale}`)
  }
}
