import Transport from "winston-transport"

type BetterStackTransportOptions = Transport.TransportStreamOptions & {
  endpoint?: string
}

/** Resolve only Better Stack HTTPS ingestion hosts; never forward a token to redirects. */
export function resolveBetterStackEndpoint(host?: string): string | undefined {
  if (!host) return "https://in.logs.betterstack.com"
  try {
    const url = new URL(host.includes("://") ? host : `https://${host}`)
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.port ||
      url.pathname !== "/" ||
      url.search ||
      url.hash ||
      !(
        url.hostname === "in.logs.betterstack.com" ||
        /^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.betterstackdata\.com$/.test(url.hostname)
      )
    )
      return undefined
    return url.origin
  } catch {
    return undefined
  }
}

/** Fire-and-forget JSON log delivery; console logging remains the source of truth. */
export class BetterStackTransport extends Transport {
  private readonly endpoint: string | undefined

  constructor(options: BetterStackTransportOptions = {}) {
    super(options)
    this.endpoint = resolveBetterStackEndpoint(
      options.endpoint ?? process.env.BETTER_STACK_INGESTING_HOST
    )
  }

  log(info: Record<string, unknown>, callback: () => void): void {
    setImmediate(() => this.emit("logged", info))
    const token = process.env.BETTER_STACK_SOURCE_TOKEN
    if (!token || !this.endpoint) {
      callback()
      return
    }
    // Raw request fields may contain personal data even after secret redaction.
    const {
      input: _input,
      output: _output,
      headers: _headers,
      query: _query,
      ...event
    } = info
    void fetch(this.endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(event),
      redirect: "error",
      signal: AbortSignal.timeout(3000),
    }).catch(() => undefined)
    callback()
  }
}
