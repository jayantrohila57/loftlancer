"use client"

import { MapCanvas, useMap } from "@packages/ui/components/map"
import type { Ref } from "react"
import { useCallback, useEffect, useState } from "react"
import type { FieldBaseProps, FieldValueProps } from "../field.types"
import { FieldShell } from "../field-shell"
import { defineFieldPlugin, requiredIssue } from "./contract"

export type GeoValue = { lat: number; lng: number } | null
export type AddressMapPluginProps = FieldBaseProps &
  FieldValueProps<GeoValue> & {
    workerUrl: string
    defaultCenter?: [number, number]
    defaultZoom?: number
    mapLabel: string
    privacyHint: string
    ref?: Ref<HTMLFieldSetElement>
  }

function MapClickPin({
  onPick,
}: {
  onPick: (lat: number, lng: number) => void
}) {
  const { map, isLoaded } = useMap()
  useEffect(() => {
    if (!map || !isLoaded) return
    const handler = (event: { lngLat: { lat: number; lng: number } }) => {
      onPick(event.lngLat.lat, event.lngLat.lng)
    }
    map.on("click", handler)
    return () => {
      map.off("click", handler)
    }
  }, [map, isLoaded, onPick])
  return null
}

function MapPinLayer({ point }: { point: GeoValue }) {
  const { map, isLoaded } = useMap()
  useEffect(() => {
    if (!map || !isLoaded || !point) return
    const sourceId = "org-address-pin"
    const layerId = "org-address-pin-layer"
    const data = {
      type: "Feature" as const,
      properties: {},
      geometry: {
        type: "Point" as const,
        coordinates: [point.lng, point.lat],
      },
    }
    if (map.getSource(sourceId)) {
      const source = map.getSource(sourceId) as unknown as {
        setData: (data: unknown) => void
      }
      source.setData(data)
    } else {
      map.addSource(sourceId, { type: "geojson", data })
      map.addLayer({
        id: layerId,
        type: "circle",
        source: sourceId,
        paint: {
          "circle-radius": 8,
          "circle-color": "#2563eb",
          "circle-stroke-width": 2,
          "circle-stroke-color": "#ffffff",
        },
      })
    }
    map.easeTo({ center: [point.lng, point.lat], duration: 300 })
    return () => {
      if (map.getLayer(layerId)) map.removeLayer(layerId)
      if (map.getSource(sourceId)) map.removeSource(sourceId)
    }
  }, [map, isLoaded, point])
  return null
}

/** The map is a Loftlancer-owned plugin. Its host owns address persistence. */
export function AddressMapPluginField({
  value,
  defaultValue,
  onValueChange,
  workerUrl,
  defaultCenter = [77.5946, 12.9716],
  defaultZoom = 10,
  mapLabel,
  privacyHint,
  ref,
  ...field
}: AddressMapPluginProps) {
  const [local, setLocal] = useState<GeoValue>(defaultValue ?? null)
  const current = value === undefined ? local : value
  const center = current
    ? ([current.lng, current.lat] as [number, number])
    : defaultCenter
  const inactive = Boolean(field.disabled || field.readOnly || field.loading)
  const onPick = useCallback(
    (lat: number, lng: number) => {
      if (inactive) return
      const next = { lat, lng }
      if (value === undefined) setLocal(next)
      onValueChange?.(next)
      field.onBlur?.()
    },
    [inactive, value, onValueChange, field.onBlur]
  )
  return (
    <FieldShell {...field} group>
      {(control) => (
        <>
          <fieldset
            {...control}
            ref={ref}
            aria-label={mapLabel}
            tabIndex={-1}
            onBlur={field.onBlur}
            className="h-56 overflow-hidden rounded-lg border"
          >
            <MapCanvas
              center={center}
              zoom={current ? Math.max(defaultZoom, 12) : defaultZoom}
              workerUrl={workerUrl}
            >
              <MapClickPin onPick={onPick} />
              <MapPinLayer point={current} />
            </MapCanvas>
          </fieldset>
          <p className="mt-2 text-xs text-muted-foreground">{privacyHint}</p>
        </>
      )}
    </FieldShell>
  )
}
export const addressMapPlugin = defineFieldPlugin<
  GeoValue,
  AddressMapPluginProps
>({
  id: "loftlancer-address-map",
  empty: null,
  Component: AddressMapPluginField,
  validate: (value, { required }) => {
    if (value === null) return required ? requiredIssue : undefined
    if (
      !Number.isFinite(value.lat) ||
      !Number.isFinite(value.lng) ||
      Math.abs(value.lat) > 90 ||
      Math.abs(value.lng) > 180
    )
      return {
        key: "loftlancer.address-map.invalid",
        fallback: "Choose valid coordinates.",
      }
    return undefined
  },
})
