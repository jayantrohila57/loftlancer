import { metric } from "@vercel/functions"

const incrementNames = [
  "loftlancer.org.created",
  "loftlancer.onboarding.starter_activated",
  "loftlancer.onboarding.completed",
] as const
const durationNames = [
  "loftlancer.onboarding.starter_duration_ms",
  "loftlancer.onboarding.finish_duration_ms",
] as const
export type OperationalMetricName =
  | (typeof incrementNames)[number]
  | (typeof durationNames)[number]
type Emit = (name: string, value: number) => void

/** Operator-only explicit opt-in; no extra provider or public user setting. The
 * deployment env flag requires redeployment. Essential logs/audit never disabled. */
export function createOperationalMetricEmitter(
  options: {
    env?: { VERCEL?: string; VERCEL_CUSTOM_METRICS_ENABLED?: string }
    emit?: Emit
  } = {}
) {
  const env = options.env ?? process.env
  const send = options.emit ?? metric
  return (name: OperationalMetricName, value: number): void => {
    if (env.VERCEL !== "1" || env.VERCEL_CUSTOM_METRICS_ENABLED !== "1") return
    const increment = (incrementNames as readonly string[]).includes(name)
    const duration = (durationNames as readonly string[]).includes(name)
    if (!increment && !duration) return
    if (
      !Number.isFinite(value) ||
      value < 0 ||
      (increment && value !== 1) ||
      (duration && value > 3_600_000)
    )
      return
    try {
      send(name, value)
    } catch {
      /* Observability failure cannot break committed business action. */
    }
  }
}
export const emitOperationalMetric = createOperationalMetricEmitter()
