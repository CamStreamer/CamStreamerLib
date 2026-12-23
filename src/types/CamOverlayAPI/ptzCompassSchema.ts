import { z } from 'zod';
import { serviceNames, coordinateSystemSchema, serviceCommonSchema } from './serviceCommonTypes';

export const ptzCompassSchema = serviceCommonSchema.extend({
    name: z.literal(serviceNames.ptzCompass),
    pos_x: z.number(),
    pos_y: z.number(),
    coordSystem: coordinateSystemSchema,
    scale: z.number().nonnegative(),
    type: z.union([z.literal('compass'), z.literal('map'), z.literal('image')]),
    // Any string, not z.url(): the camera stores and returns the image address as unchecked free text,
    // so a URL check here would reject the list of all widgets because of one compass.
    image: z.string(), // file:///usr/local/packages/camoverlay/localdata/user_images/vodnik-1.png
    northPan: z.number(), // Pan in degrees
    cameraPosX: z.number(), // Used only if type is 'map' or 'image'
    cameraPosY: z.number(),
    colorScheme: z.enum(['black', 'white', 'orange']),
    generalLng: z.number().optional(),
    generalLat: z.number().optional(),
    generalZoom: z.number().nonnegative().optional(),
    generalMapType: z.string().optional(),
    generalIframeWidth: z.number().optional(),
    generalIframeHeight: z.number().optional(),
    generalAddress: z.string().optional(),
    showDegrees: z.boolean().default(false),
});
