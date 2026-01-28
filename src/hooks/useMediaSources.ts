import { getMediaSources } from "@/lib/utils";
import { useCallback, useEffect, useReducer } from "react"

export type SourceDeviceStateProps = {
    displays?: {
        appIcon: null;
        display_id: string;
        id: string;
        name: string;
        thumbnail: unknown[];
    }[];
    audioInputs?: {
        deviceId: string;
        kind: string;
        label: string;
        groupId: string;
    }[];
    error?: string | null;
    isPending?: boolean;
};

export type DisplayDeviceActionProps = {
    type: 'GET_DEVICES' | 'SET_ERROR' | 'SET_PENDING'
    payload: SourceDeviceStateProps
}

export const userMediaSources = () => {
    const [state, action] = useReducer((state: SourceDeviceStateProps, action: DisplayDeviceActionProps) => {
        switch(action.type){
            case 'GET_DEVICES':
                return { ...state, ...action.payload, error: null }
            case 'SET_ERROR':
                return { ...state, isPending: false, error: action.payload.error }
            case 'SET_PENDING':
                return { ...state, isPending: true }
            default:
                return state
        }
    }, {
        displays: [],
        audioInputs: [],
        error: null,
        isPending: false,
    }
    )

    // const fetchMediaResources = () => {
    //     action({ type: 'GET_DEVICES', payload: { isPending: true }})
    //     getMediaSources().then((sources) => action({
    //         type: 'GET_DEVICES',
    //         payload: {
    //             displays: sources.displays,
    //             audioInputs: sources.audio,
    //             isPending: false,
    //         }
    //     })).catch((error)=>{console.log(error)})
    // }

    const fetchMediaResources = useCallback(async () => {
        action({ type: 'SET_PENDING', payload: {} });
        try {
            const sources = await getMediaSources();
            action({
                type: 'GET_DEVICES',
                payload: {
                    displays: sources.displays,
                    audioInputs: sources.audio,
                    isPending: false,
                }
            });
        } catch (error) {
            console.error("Failed to fetch media sources:", error);
            action({
                type: 'SET_ERROR',
                payload: { error: "Permission denied or devices not found "}
            })
        }
    }, [])

    // Automatically fetch on mount
    useEffect(() => {
        fetchMediaResources();
    }, [fetchMediaResources]);
    
    return { state, fetchMediaResources }
}