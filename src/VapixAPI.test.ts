import { VapixAPI } from './VapixAPI';
import { IClient, TResponse } from './internal/types';

import { describe, test, expect, jest, afterEach } from '@jest/globals';

const createApi = (xml: string) => {
    const client: IClient<TResponse, unknown> = {
        get: () => Promise.resolve(new Response(xml)),
        post: () => Promise.reject(new Error('unused')),
    };
    return new VapixAPI(client);
};

const createParamApi = (params: string) => {
    const client: IClient<TResponse, unknown> = {
        get: () => Promise.reject(new Error('unused')),
        post: () => Promise.resolve(new Response(params)),
    };
    return new VapixAPI(client);
};

describe('VapixAPI', () => {
    describe('getApplicationList', () => {
        afterEach(() => {
            jest.restoreAllMocks();
        });

        test('skips the nameless entry of the live camera list', async () => {
            const debugSpy = jest.spyOn(console, 'debug').mockImplementation(() => {});
            const api = createApi(`<reply result="ok">
 <application Name="camstreamer" NiceName="CamStreamer App" Vendor="CamStreamer" Version="5.0-15" ApplicationID="413135" License="None" Status="Running" ConfigurationPage="local/camstreamer/settings.html" />
 <application Name="" License="None" Status="Stopped" />
 <application Name="vmd" NiceName="AXIS Video Motion Detection" Vendor="Axis Communications" Version="4.4-5" ApplicationID="143440" License="None" Status="Stopped" ConfigurationPage="local/vmd/config.html" VendorHomePage="http://www.axis.com" LicenseName="Proprietary" />
</reply>`);

            await expect(api.getApplicationList()).resolves.toEqual([
                {
                    Name: 'camstreamer',
                    NiceName: 'CamStreamer App',
                    Vendor: 'CamStreamer',
                    Version: '5.0-15',
                    ApplicationID: '413135',
                    License: 'None',
                    Status: 'Running',
                    ConfigurationPage: 'local/camstreamer/settings.html',
                    appId: 'CamStreamer',
                },
                {
                    Name: 'vmd',
                    NiceName: 'AXIS Video Motion Detection',
                    Vendor: 'Axis Communications',
                    Version: '4.4-5',
                    ApplicationID: '143440',
                    License: 'None',
                    Status: 'Stopped',
                    ConfigurationPage: 'local/vmd/config.html',
                    VendorHomePage: 'http://www.axis.com',
                    LicenseName: 'Proprietary',
                    appId: null,
                },
            ]);
            expect(debugSpy).toHaveBeenCalledTimes(1);
            expect(debugSpy.mock.calls[0]).toContainEqual({ Name: '', License: 'None', Status: 'Stopped' });
        });

        test.each([
            {
                name: 'an entry without a name',
                xml: '<reply result="ok"><application Name="vmd" NiceName="AXIS Video Motion Detection" Vendor="Axis Communications" Version="4.4-5" License="None" Status="Stopped" /><application License="None" Status="Stopped" /></reply>',
                expected: [
                    {
                        Name: 'vmd',
                        NiceName: 'AXIS Video Motion Detection',
                        Vendor: 'Axis Communications',
                        Version: '4.4-5',
                        License: 'None',
                        Status: 'Stopped',
                        appId: null,
                    },
                ],
            },
            {
                name: 'a named entry missing informational fields',
                xml: '<reply result="ok"><application Name="vmd" NiceName="AXIS Video Motion Detection" Vendor="Axis Communications" Version="4.4-5" License="None" Status="Stopped" /><application Name="broken" License="None" Status="Stopped" /></reply>',
                expected: [
                    {
                        Name: 'vmd',
                        NiceName: 'AXIS Video Motion Detection',
                        Vendor: 'Axis Communications',
                        Version: '4.4-5',
                        License: 'None',
                        Status: 'Stopped',
                        appId: null,
                    },
                ],
            },
        ])('skips invalid entries individually: $name', async ({ xml, expected }) => {
            const debugSpy = jest.spyOn(console, 'debug').mockImplementation(() => {});

            await expect(createApi(xml).getApplicationList()).resolves.toEqual(expected);
            expect(debugSpy).toHaveBeenCalledTimes(1);
        });

        test.each([
            {
                name: 'drops attributes outside the schema',
                xml: '<reply result="ok"><application Name="camoverlay" NiceName="CamOverlay App" Vendor="CamStreamer" Version="3.0-1" License="None" Status="Running" Unexpected="value" /></reply>',
                expected: [
                    {
                        Name: 'camoverlay',
                        NiceName: 'CamOverlay App',
                        Vendor: 'CamStreamer',
                        Version: '3.0-1',
                        License: 'None',
                        Status: 'Running',
                        appId: 'CamOverlay',
                    },
                ],
            },
            {
                name: 'maps an application outside the core CamStreamer apps to its appId',
                xml: '<reply result="ok"><application Name="sporttracker" NiceName="SportTracker App" Vendor="CamStreamer" Version="1.0-1" License="None" Status="Running" /></reply>',
                expected: [
                    {
                        Name: 'sporttracker',
                        NiceName: 'SportTracker App',
                        Vendor: 'CamStreamer',
                        Version: '1.0-1',
                        License: 'None',
                        Status: 'Running',
                        appId: 'SportTracker',
                    },
                ],
            },
            {
                name: 'maps a capitalised application name to its appId',
                xml: '<reply result="ok"><application Name="CamOverlay" NiceName="CamOverlay App" Vendor="CamStreamer" Version="3.0-1" License="None" Status="Running" /></reply>',
                expected: [
                    {
                        Name: 'CamOverlay',
                        NiceName: 'CamOverlay App',
                        Vendor: 'CamStreamer',
                        Version: '3.0-1',
                        License: 'None',
                        Status: 'Running',
                        appId: 'CamOverlay',
                    },
                ],
            },
            {
                name: 'returns an empty list when the camera has no applications',
                xml: '<reply result="ok"></reply>',
                expected: [],
            },
        ])('returns every valid entry with its appId and logs nothing: $name', async ({ xml, expected }) => {
            const debugSpy = jest.spyOn(console, 'debug').mockImplementation(() => {});

            await expect(createApi(xml).getApplicationList()).resolves.toEqual(expected);
            expect(debugSpy).not.toHaveBeenCalled();
        });
    });

    describe('getGuardTourList', () => {
        const createGuardTourParams = (index: number, running: 'yes' | 'no') => `root.GuardTour.G${index}.CamNbr=1
root.GuardTour.G${index}.Name=GuardTour${index + 1}
root.GuardTour.G${index}.RandomEnabled=no
root.GuardTour.G${index}.Running=${running}
root.GuardTour.G${index}.TimeBetweenSequences=0
`;

        test('returns an empty list when the camera has no guard tours', async () => {
            await expect(createParamApi('').getGuardTourList()).resolves.toEqual([]);
        });

        test('returns a guard tour with all its steps', async () => {
            const api = createParamApi(`${createGuardTourParams(0, 'no')}root.GuardTour.G0.Tour.T0.MoveSpeed=40
root.GuardTour.G0.Tour.T0.Position=1
root.GuardTour.G0.Tour.T0.PresetNbr=3
root.GuardTour.G0.Tour.T0.WaitTime=5
root.GuardTour.G0.Tour.T0.WaitTimeViewType=Seconds
root.GuardTour.G0.Tour.T1.MoveSpeed=70
root.GuardTour.G0.Tour.T1.Position=2
root.GuardTour.G0.Tour.T1.PresetNbr=4
root.GuardTour.G0.Tour.T1.WaitTime=10
root.GuardTour.G0.Tour.T1.WaitTimeViewType=Seconds
`);

            await expect(api.getGuardTourList()).resolves.toEqual([
                {
                    id: 'GuardTour.G0',
                    camNbr: '1',
                    name: 'GuardTour1',
                    randomEnabled: 'no',
                    running: 'no',
                    timeBetweenSequences: '0',
                    tour: [
                        { moveSpeed: '40', position: '1', presetNbr: '3', waitTime: '5', waitTimeViewType: 'Seconds' },
                        { moveSpeed: '70', position: '2', presetNbr: '4', waitTime: '10', waitTimeViewType: 'Seconds' },
                    ],
                },
            ]);
        });

        test('returns guard tours that follow a gap in the numbering', async () => {
            const api = createParamApi(createGuardTourParams(1, 'no') + createGuardTourParams(3, 'no'));

            await expect(api.getGuardTourList()).resolves.toMatchObject([
                { id: 'GuardTour.G1', name: 'GuardTour2' },
                { id: 'GuardTour.G3', name: 'GuardTour4' },
            ]);
        });

        test('distinguishes a running guard tour from a stopped one', async () => {
            const api = createParamApi(createGuardTourParams(0, 'no') + createGuardTourParams(1, 'yes'));

            await expect(api.getGuardTourList()).resolves.toMatchObject([
                { id: 'GuardTour.G0', running: 'no' },
                { id: 'GuardTour.G1', running: 'yes' },
            ]);
        });
    });
});
