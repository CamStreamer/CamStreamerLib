import { z } from 'zod';

export type TImportDataType = 'MAP_DATA' | 'SERVER_DATA' | 'ALL';
export type TExportDataType = 'NIGHT_SKY_CALIBRATION_DATA' | 'ALL';

//   ----------------------------------------
//                 Settings
//   ----------------------------------------

export const connectionSchema = z.object({
    protocol: z.union([z.literal('http'), z.literal('https'), z.literal('https_insecure')]),
    ip: z.union([z.ipv4(), z.ipv6(), z.literal('')]),
    port: z.number().positive().lt(65535),
    user: z.string(),
    pass: z.string(),
});
export type TConnection = z.infer<typeof connectionSchema>;

export const milestoneCameraListSchema = z
    .object({
        index: z.number(),
        value: z.string(),
        label: z.string(),
    })
    .array();
export type TMilestoneCameraOption = z.infer<typeof milestoneCameraListSchema>[number];

export const widgetSchema = z.object({
    enabled: z.boolean().default(true),
    coord: z.union([
        z.literal('top_left'),
        z.literal('top_right'),
        z.literal('bottom_left'),
        z.literal('bottom_right'),
    ]),
    posX: z.number().nonnegative(),
    posY: z.number().nonnegative(),
    scale: z.number().positive(),
});

const widgetUnitsSchema = z.union([z.literal('metric'), z.literal('imperial'), z.literal('rotate')]);
export type TWidgetUnits = z.infer<typeof widgetUnitsSchema>;

const labelOptionsSchema = z.union([
    z.literal('blank'),
    z.literal('registration'),
    z.literal('call_sign'),
    z.literal('flight_number'),
    z.literal('icao'),
]);
export type TLabelOption = z.infer<typeof labelOptionsSchema>;

const aircraftIdentificationLabelSchema = z.object({
    firstRow: labelOptionsSchema,
    secondRow: labelOptionsSchema,
    thirdRow: labelOptionsSchema,
    fourthRow: labelOptionsSchema,
    opacity: z.number().nonnegative(),
});

const droneLabelOptionsSchema = z.union([z.literal('blank'), z.literal('remote_id')]);
export type TDroneLabelOption = z.infer<typeof droneLabelOptionsSchema>;

const droneIdentificationLabelSchema = z.object({
    firstRow: droneLabelOptionsSchema,
    opacity: z.number().nonnegative(),
});

const DEFAULT_DRONE_IDENTIFICATION_LABEL: z.infer<typeof droneIdentificationLabelSchema> = {
    firstRow: 'remote_id',
    opacity: 30,
};

const identificationLabelSchema = z.union([
    z.object({
        aircraft: aircraftIdentificationLabelSchema,
        drone: droneIdentificationLabelSchema.default(DEFAULT_DRONE_IDENTIFICATION_LABEL),
    }),
    // Settings saved before drone labels existed hold the aircraft label at the top level
    aircraftIdentificationLabelSchema.transform((aircraft) => ({
        aircraft,
        drone: { ...DEFAULT_DRONE_IDENTIFICATION_LABEL },
    })),
]);

const captureConfigSchema = z.object({
    defaultCaptureSizeMeters: z.number().positive(),
    captureSizeExtensionMeters: z.number().positive(),
});

const DEFAULT_CAPTURE_CONFIG: z.infer<typeof captureConfigSchema> = {
    defaultCaptureSizeMeters: 120,
    captureSizeExtensionMeters: 80,
};

const cameraConfigSchema = z.union([
    z.object({
        aircraft: captureConfigSchema,
        drone: captureConfigSchema.default(() => ({ ...DEFAULT_CAPTURE_CONFIG })),
    }),
    // Settings saved before the drone capture config existed share one config for all targets
    z
        .object({
            defaultCaptureSizeMeters: z.number().positive().default(DEFAULT_CAPTURE_CONFIG.defaultCaptureSizeMeters),
            captureSizeExtensionMeters: z
                .number()
                .positive()
                .default(DEFAULT_CAPTURE_CONFIG.captureSizeExtensionMeters),
        })
        // keeps an invalid new-shape config from being parsed as legacy and reset to defaults
        .strict()
        .transform((captureConfig) => ({
            aircraft: captureConfig,
            drone: { ...captureConfig },
        })),
]);

export const adsbSacSicSchema = z.object({
    sac: z.number().int().min(0).max(255),
    sic: z.number().int().min(0).max(255),
});
export type TAdsbSacSic = z.infer<typeof adsbSacSicSchema>;

export const cameraSettingsSchema = z.object({
    units: z.union([z.literal('metric'), z.literal('imperial')]).default('imperial'),
    adsbSource: z
        .object({
            enabled: z.boolean().default(true),
            ip: z.union([z.ipv4(), z.ipv6(), z.literal('')]),
            port: z.number().positive().lt(65535),
            useSystemTime: z.boolean().default(false),
            protocol: z.union([z.literal('beast'), z.literal('asterix')]).default('beast'),
            // ASTERIX only; Beast always connects over TCP
            transport: z.union([z.literal('tcp'), z.literal('udp')]).default('tcp'),
            multicastGroup: z.union([z.ipv4(), z.literal('')]).default(''),
            multicastInterface: z.union([z.ipv4(), z.literal('')]).default(''),
            sacSicFilter: adsbSacSicSchema.array().default([]),
        })
        .default({
            enabled: true,
            ip: '',
            port: 30334,
            useSystemTime: false,
            protocol: 'beast',
            transport: 'tcp',
            multicastGroup: '',
            multicastInterface: '',
            sacSicFilter: [],
        }),
    dronetagSource: z
        .object({
            enabled: z.boolean().default(false),
        })
        .default({ enabled: false }),
    camera: connectionSchema.default({
        protocol: 'http',
        ip: '127.0.0.1',
        port: 80,
        user: 'root',
        pass: '',
    }),
    cameraCalibrationProcessConfig: z
        .object({
            nightSkyCalibrationEnabled: z.boolean(),
            scheduleNightSkyCalibrationTimestamp: z.number(),
            nightSkyCalibrationRepeatCount: z.number().int().min(1).max(6).default(1),
            nightSkyCalibrationFocusValue: z.number().int().min(1).max(9999).default(9000),
            focusCalibrationPoints: z.string().default(''),
        })
        .default({
            nightSkyCalibrationEnabled: false,
            scheduleNightSkyCalibrationTimestamp: 0,
            nightSkyCalibrationRepeatCount: 1,
            nightSkyCalibrationFocusValue: 9000,
            focusCalibrationPoints: '',
        }),
    cameraConfig: cameraConfigSchema.default(() => ({
        aircraft: { ...DEFAULT_CAPTURE_CONFIG },
        drone: { ...DEFAULT_CAPTURE_CONFIG },
    })),
    stream: z
        .object({
            width: z.number().positive(),
            height: z.number().positive(),
        })
        .default({ width: 1920, height: 1080 }),
    imageConfig: z
        .object({
            dayAperture: z.number().nonnegative().min(0).max(100),
            nightAperture: z.number().nonnegative().min(0).max(100),
            maxGain: z.number().nonnegative().min(0).max(100).default(100),
        })
        .default({ dayAperture: 50, nightAperture: 0, maxGain: 100 }),
    airportConfig: z
        .object({
            icao: z.string().default(''),
            centerLat: z.number(),
            centerLon: z.number(),
            radius: z.number().nonnegative().default(10000),
        })
        .default({
            icao: '',
            centerLat: 0,
            centerLon: 0,
            radius: 10000,
        }),
    trackingConfig: z
        .object({
            prioritizeEmergency: z.boolean(),
            trackingZoneWeightIncrease: z.number().int().nonnegative().default(0),
            guardTourEnabled: z.boolean().default(false),
            guardTourId: z.number().int().nonnegative().default(0),
        })
        .default({ prioritizeEmergency: true, trackingZoneWeightIncrease: 0, guardTourEnabled: false, guardTourId: 0 }),
    overlayText: z
        .object({
            displayIcao: z.boolean().optional(),
            displayRegistration: z.boolean().optional(),
            displayFlightNumber: z.boolean().optional(),
            displayCallsign: z.boolean().optional(),
            displayAltitude: z.boolean().optional(),
            displayVelocity: z.boolean().optional(),
            displayDistance: z.boolean().optional(),
            displayFOV: z.boolean().optional(),
            displayPTError: z.boolean().optional(),
            displayPTZSpeed: z.boolean().optional(),
            displayVelocityData: z.boolean().optional(),
            displayAdsbVelocityData: z.boolean().optional(),
            displaySignalQuality: z.boolean().optional(),
            displayAutoTrackingInfo: z.boolean().optional(),
            displayGPSCoords: z.boolean().optional(),
            displayVapixQuery: z.boolean().optional(),
            displayFocus: z.boolean().optional(),
            displayAperture: z.boolean().optional(),
            displayAircraftInfo: z.boolean().optional(),
            displaySunDistance: z.boolean().optional(),
            displayTickTime: z.boolean().optional(),
            displaySystemInfo: z.boolean().optional(),
        })
        .optional(),
    widget: widgetSchema
        .extend({
            units: widgetUnitsSchema.default('rotate'),
        })
        .default({
            enabled: true,
            coord: 'top_right',
            posX: 10,
            posY: 10,
            scale: 100,
            units: 'rotate',
        }),
    airportWidget: widgetSchema
        .extend({
            showWeather: z.boolean().default(false),
            weatherLocationKey: z.string().default(''),
            weatherLocationName: z.string().default(''),
            windSpeedUnits: widgetUnitsSchema.default('rotate'),
            temperatureUnits: widgetUnitsSchema.default('rotate'),
        })
        .default({
            enabled: true,
            coord: 'top_left',
            posX: 10,
            posY: 10,
            scale: 100,
            showWeather: false,
            weatherLocationKey: '',
            weatherLocationName: '',
            windSpeedUnits: 'rotate',
            temperatureUnits: 'rotate',
        }),
    fr24FlightInfoSource: z
        .object({
            enabled: z.boolean().default(false),
            priority: z.number().int().positive().default(1),
            apiToken: z.string().default(''),
            validateFlights: z.boolean().default(true),
        })
        .default({
            enabled: false,
            priority: 1,
            apiToken: '',
            validateFlights: true,
        }),
    radarcapeFlightInfoSource: z
        .object({
            enabled: z.boolean().default(false),
            priority: z.number().int().positive().default(2),
            ip: z.union([z.ipv4(), z.ipv6(), z.literal('')]).default(''),
            port: z.number().positive().lt(65535).default(80),
        })
        .default({
            enabled: false,
            priority: 2,
            ip: '',
            port: 80,
        }),
    identificationLabel: identificationLabelSchema.default({
        aircraft: {
            firstRow: 'icao',
            secondRow: 'call_sign',
            thirdRow: 'blank',
            fourthRow: 'blank',
            opacity: 30,
        },
        drone: DEFAULT_DRONE_IDENTIFICATION_LABEL,
    }),
    acs: connectionSchema
        .extend({
            enabled: z.boolean(),
            sourceKey: z.string(),
        })
        .default({
            enabled: false,
            protocol: 'https_insecure',
            ip: '',
            port: 29204,
            user: '',
            pass: '',
            sourceKey: '',
        }),
    milestone: connectionSchema
        .extend({
            enabled: z.boolean(),
            cameraList: z.string().array().default([]),
        })
        .default({
            enabled: false,
            protocol: 'https_insecure',
            ip: '',
            port: 443,
            user: '',
            pass: '',
            cameraList: [],
        }),
    camstreamerIntegration: z
        .object({
            adPlacementEnabled: z.boolean(),
            adMinIntervalSec: z.number().int().nonnegative(),
            adShortDurationSec: z.number().int().nonnegative(),
            adLongDurationSec: z.number().int().nonnegative(),
        })
        .default({
            adPlacementEnabled: false,
            adMinIntervalSec: 1800,
            adShortDurationSec: 10,
            adLongDurationSec: 30,
        }),
});
export type TCameraSettings = z.infer<typeof cameraSettingsSchema>;

export const serverSettingsSchema = z.object({
    cameraCalibration: z
        .object({
            posLat: z.number(),
            posLon: z.number(),
            geoidHN: z.number(),
            altitudeAmsl: z.number(),
            rotationEast: z.number(),
            rotationNorth: z.number(),
            rotationUp: z.number(),
            tiltTransformationCoefA: z.number(),
            tiltCameraKnownPoint: z.number(),
            tiltRealKnownPoint: z.number(),
            calibrationParamA: z.number().default(0), // internal calibration parameter
            calibrationParamB: z.number().default(0), // internal calibration parameter
            calibrationParamC: z.number().default(0), // internal calibration parameter
            calibrationParamD: z.number().default(0), // internal calibration parameter
            panErrorCorrection: z
                .array(
                    z.object({
                        cameraPan: z.number(),
                        realPan: z.number(),
                    })
                )
                .default([]),
        })
        .default({
            posLat: 50,
            posLon: 14,
            geoidHN: 45,
            altitudeAmsl: 372,
            rotationEast: 0,
            rotationNorth: 0,
            rotationUp: 0,
            tiltTransformationCoefA: 1.0,
            tiltCameraKnownPoint: 90,
            tiltRealKnownPoint: 90,
            calibrationParamA: 0,
            calibrationParamB: 0,
            calibrationParamC: 0,
            calibrationParamD: 0,
            panErrorCorrection: [],
        }),
});
export type TServerSettings = z.infer<typeof serverSettingsSchema>;

//   ----------------------------------------
//             Planes & Tracking
//   ----------------------------------------

export type ICAO = string;

export const getIcaoSchema = z.object({
    icao: z.string(),
    targetId: z.string(),
});
export type TGetIcaoByOption = 'registration' | 'callsign';

export const trackingModeSchema = z.object({
    mode: z.union([z.literal('MANUAL'), z.literal('AUTOMATIC')]).default('AUTOMATIC'),
});
export type TTrackingMode = z.infer<typeof trackingModeSchema>;

export const flightInfoSchema = z.object({
    callsign: z.string().optional(),
    flightNumber: z.string().optional(),
    registration: z.string().optional(),
    aircraftType: z.string().optional(),
    airlines: z.string().optional(),
    originAirport: z
        .object({
            icao: z.string().optional(),
            iata: z.string().optional(),
            city: z.string().optional(),
        })
        .optional(),
    destinationAirport: z.object({
        icao: z.string().optional(),
        iata: z.string().optional(),
        city: z.string().optional(),
    }),
    flightImages: z
        .array(
            z.object({
                src: z.string().optional(),
                photographer: z.string().optional(),
            })
        )
        .optional(),
});
export type TFlightInfo = z.infer<typeof flightInfoSchema>;

//   ----------------------------------------
//                    Lists
//   ----------------------------------------

export const listEntryDomainSchema = z.enum(['adsb', 'remoteId']);
export const listEntryIdTypeSchema = z.enum(['icao', 'type_icao', 'drone_mac', 'operator_mac', 'category']);

export type TListEntryDomain = z.infer<typeof listEntryDomainSchema>;
export type TListEntryIdType = z.infer<typeof listEntryIdTypeSchema>;

export const listEntrySchema = z.object({
    domain: listEntryDomainSchema,
    idType: listEntryIdTypeSchema,
    idValue: z.string().min(1),
});

export const priorityListEntrySchema = listEntrySchema.extend({
    priority: z.number().int().min(1),
});

export type TListEntry = z.infer<typeof listEntrySchema>;
export type TPriorityListEntry = z.infer<typeof priorityListEntrySchema>;

export const whiteListSchema = z.object({
    list: z.array(listEntrySchema).default([]),
});

export const blackListSchema = z.object({
    list: z.array(listEntrySchema).default([]),
});

export const priorityListSchema = z.object({
    list: z.array(priorityListEntrySchema).default([]),
});

export const friendlyListSchema = z.object({
    list: z.array(listEntrySchema).default([]),
});

export type TWhiteList = z.infer<typeof whiteListSchema>;
export type TBlackList = z.infer<typeof blackListSchema>;
export type TPriorityList = z.infer<typeof priorityListSchema>;
export type TFriendlyList = z.infer<typeof friendlyListSchema>;

//   ----------------------------------------
//                 Map & Zones
//   ----------------------------------------

export const mapTypeSchema = z.enum(['roadmap', 'satellite']);
export type TMapType = z.infer<typeof mapTypeSchema>;

export const mapInfoSchema = z.object({
    minZoom: z.number().nonnegative(),
    maxZoom: z.number().nonnegative(),
    mapTypes: z.array(mapTypeSchema),
    tileSize: z.number().nonnegative(),
});
export type TMapInfo = z.infer<typeof mapInfoSchema>;

export const domainIdSchema = z.enum(['adsb', 'remoteId']);
export type TDomainId = z.infer<typeof domainIdSchema>;

export const zonePerimeterSchema = z.enum(['none', 'outer', 'inner']);
export type TZonePerimeter = z.infer<typeof zonePerimeterSchema>;

export const zonesSchema = z.object({
    zones: z
        .array(
            z.object({
                enabled: z.boolean().default(true),
                name: z.string().optional(),
                area: z
                    .array(
                        z.object({
                            lat: z.number(),
                            lon: z.number(),
                        })
                    )
                    .nonempty(),
                minAltitudeAmsl: z.number().optional(),
                maxAltitudeAmsl: z.number().optional(),
                minSpeedKmph: z.number().optional(),
                maxSpeedKmph: z.number().optional(),
                flightDirection: z.enum(['all', 'arrival', 'departure']).default('all'),
                runwayDirectionDeg: z.number().min(0).max(360).optional(),
                weight: z.number(),
                perimeter: zonePerimeterSchema.default('none'),
                trackingDomains: z.array(domainIdSchema).default(['adsb', 'remoteId']),
            })
        )
        .default([]),
});
export type TZones = z.infer<typeof zonesSchema>;

//   ----------------------------------------
//                 Tracking domain & categories
//   ----------------------------------------

// Central catalogue of tracking domain descriptors + categories (the domain id
// enum itself, `domainIdSchema`, lives in the Map & Zones section above). This is
// the single source of truth shared between `getDomainList.cgi` and the per-flight
// classification used when emitting WS events. Update this module when a
// new domain or BDS08 category needs to be exposed to API consumers.

// Short icon enum reused by the React frontend (Assets/images/svg/planes/...).
// Keep these strings stable; consumers display the matching SVG asset.
const categoryIconSchema = z.enum(['small', 'large', 'heavy', 'helicopter', 'drone', 'operator', 'vehicle', 'unknown']);
export type TCategoryIcon = z.infer<typeof categoryIconSchema>;

const categoryDescriptorSchema = z.object({
    categoryId: z.string(),
    uiName: z.string(),
    icon: categoryIconSchema,
});
export type TCategoryDescriptor = z.infer<typeof categoryDescriptorSchema>;

const domainDescriptorSchema = z.object({
    uiName: z.string(),
    icon: categoryIconSchema,
    categoryList: z.array(categoryDescriptorSchema),
});
export type TDomainDescriptor = z.infer<typeof domainDescriptorSchema>;

export const domainListSchema = z.partialRecord(domainIdSchema, domainDescriptorSchema);
export type TDomainList = z.infer<typeof domainListSchema>;

// ADS-B categoryId strings. Naming convention: `<SET>_<NAME>` where SET is
// the BDS08 emitter category set letter (A/B/C) and NAME describes the
// category. Set D and the "no category info" (category=0) values are not
// enumerated because they carry no usable classification.
export const ADSB_CATEGORY_IDS = {
    A_LIGHT: 'A_LIGHT',
    A_SMALL: 'A_SMALL',
    A_LARGE: 'A_LARGE',
    A_HIGH_VORTEX: 'A_HIGH_VORTEX',
    A_HEAVY: 'A_HEAVY',
    A_HIGH_PERF: 'A_HIGH_PERF',
    A_ROTORCRAFT: 'A_ROTORCRAFT',
    B_GLIDER: 'B_GLIDER',
    B_LIGHTER_THAN_AIR: 'B_LIGHTER_THAN_AIR',
    B_PARACHUTIST: 'B_PARACHUTIST',
    B_ULTRALIGHT: 'B_ULTRALIGHT',
    B_UAV: 'B_UAV',
    B_SPACE: 'B_SPACE',
    C_SURFACE_EMERGENCY: 'C_SURFACE_EMERGENCY',
    C_SERVICE_VEHICLE: 'C_SERVICE_VEHICLE',
    C_POINT_OBSTACLE: 'C_POINT_OBSTACLE',
    C_CLUSTER_OBSTACLE: 'C_CLUSTER_OBSTACLE',
    C_LINE_OBSTACLE: 'C_LINE_OBSTACLE',
    UNKNOWN: 'UNKNOWN',
} as const;

export const REMOTE_ID_CATEGORY_IDS = {
    DRONE: 'DRONE',
    OPERATOR: 'OPERATOR',
} as const;
