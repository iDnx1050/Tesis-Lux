/**
 * Datos geográficos y lógica de precios por zona para Chile.
 *
 * La sede central de Luxx está en Santiago (Región Metropolitana): el precio
 * base del plan aplica ahí, con recargos por comunas periféricas. El resto de
 * las regiones tiene un precio fijo que ya contempla el traslado del elenco.
 *
 * Compartido entre el perfil del vedeto y el checkout para mantener una única
 * fuente de verdad sobre precios y ubicaciones.
 */

export type Commune = { name: string; surcharge?: number }

export interface Region {
  id: string
  name: string
  /** Precio fijo del show en esta región. `null` = usa precio base del plan (Metropolitana). */
  price: number | null
  /** Nota de traslado mostrada al usuario. */
  note: string
  /** Si el traslado requiere pasajes aéreos coordinados aparte. */
  flight: boolean
}

/** Regiones habilitadas para reservas. */
export const REGIONS: Region[] = [
  { id: 'valparaiso',    name: 'Valparaíso',                price: 180000, note: 'Recargo por traslado', flight: false },
  { id: 'metropolitana', name: 'Metropolitana de Santiago', price: null,   note: '',                     flight: false },
]

export const COMMUNES: Record<string, Commune[]> = {
  valparaiso:    ['Valparaíso','Casablanca','Concón','Juan Fernández','Puchuncaví','Quintero','Viña del Mar','Isla de Pascua','Los Andes','Calle Larga','Rinconada','San Esteban','La Ligua','Cabildo','Papudo','Petorca','Zapallar','Quillota','La Calera','Hijuelas','La Cruz','Nogales','San Antonio','Algarrobo','Cartagena','El Quisco','El Tabo','Santo Domingo','San Felipe','Catemu','Llaillay','Panquehue','Putaendo','Santa María','Quilpué','Limache','Olmué','Villa Alemana'].map(n => ({ name: n })),
  metropolitana: [
    ...['Alhué','Calera de Tango','Cerrillos','Cerro Navia','Conchalí','Curacaví','El Bosque','El Monte','Estación Central','Huechuraba','Independencia','Isla de Maipo','La Cisterna','La Florida','La Granja','La Pintana','La Reina','Las Condes','Lo Barnechea','Lo Espejo','Lo Prado','Macul','Maipú','María Pinto','Melipilla','Ñuñoa','Padre Hurtado','Paine','Pedro Aguirre Cerda','Peñaflor','Peñalolén','Pirque','Providencia','Puente Alto','Quilicura','Quinta Normal','Recoleta','Renca','San Bernardo','San Joaquín','San José de Maipo','San Miguel','San Pedro','San Ramón','Santiago','Talagante','Tiltil','Valle Grande','Vitacura'].map(n => ({ name: n })),
    { name: 'Pudahuel', surcharge: 20000 },
    { name: 'Colina',   surcharge: 20000 },
    { name: 'Lampa',    surcharge: 20000 },
    { name: 'Buin',     surcharge: 20000 },
  ],
}

/** Región Metropolitana como fallback seguro. */
export const DEFAULT_REGION = REGIONS.find(r => r.id === 'metropolitana')!

export function findRegion(id: string): Region {
  return REGIONS.find(r => r.id === id) ?? DEFAULT_REGION
}

export function findCommune(regionId: string, name: string): Commune | undefined {
  const list = COMMUNES[regionId] ?? []
  return list.find(c => c.name === name) ?? list[0]
}

export interface LocationPricing {
  region: Region
  commune: Commune | undefined
  /** Precio base del plan (sin ajustes). */
  base: number
  /** Precio del show ya ajustado por la ubicación (plan + zona/comuna). */
  effective: number
  /** Recargo por comuna periférica (solo Metropolitana). */
  communeSurcharge: number
  /** Diferencia por zona respecto al precio base (regiones fuera de Santiago). */
  zoneCharge: number
}

/**
 * Calcula el precio de un show según el plan base y la ubicación elegida.
 * - Metropolitana: precio base + recargo de comuna (si aplica).
 * - Otras regiones: precio fijo regional; `zoneCharge` = diferencia vs. base.
 */
export function locationPricing(basePrice: number, regionId: string, communeName: string): LocationPricing {
  const region = findRegion(regionId)
  const commune = findCommune(regionId, communeName)

  if (region.id === 'metropolitana') {
    const communeSurcharge = commune?.surcharge ?? 0
    return {
      region,
      commune,
      base: basePrice,
      effective: basePrice + communeSurcharge,
      communeSurcharge,
      zoneCharge: 0,
    }
  }

  const effective = region.price ?? basePrice
  return {
    region,
    commune,
    base: basePrice,
    effective,
    communeSurcharge: 0,
    zoneCharge: effective - basePrice,
  }
}
