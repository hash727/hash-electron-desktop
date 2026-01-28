import { hidePluginWindow } from "./utils"
import { v4 as uuid } from 'uuid'
import io from 'socket.io-client'

let videoTransferFileName: string | undefined;
let mediaRecorder: MediaRecorder
let userId: string

const socket = io(import.meta.env.VITE_SOCKET_URL as string)

export const startRecording = async (onSources: {
    screen: string
    audio: string
    id: string
}) => {
    videoTransferFileName = `${uuid()}-${onSources?.id.slice(0,8)}.webm`
    // hidePluginWindow(true)
    
    //  WAIT 500ms for Electron/OS to finish window animations/resizing
    // This prevents the WGC "ProcessFrame failed" error
    await new Promise(resolve => setTimeout(resolve, 500));

    if(mediaRecorder && mediaRecorder.state === 'inactive'){
        mediaRecorder.start(1000)
        console.log("Recording effectively started")
    }else{
        console.error("Recorder not ready. State:", mediaRecorder?.state)
    }
}

export const onStopRecording = () => mediaRecorder.stop()
export const stopRecording = () => {
    console.log('stop rec triggered')
    hidePluginWindow(false);
    socket.emit("process-video",{
        filename: videoTransferFileName,
        userId,
    })
}

export const onDataAvailable = async (e: BlobEvent) => {
    if(e.data && e.data.size > 0){
        // convert Blob to ArrayBuffer for reliable socket transmission
        // const buffer = await e.data.arrayBuffer();
        socket.emit("video-chunks", {
            chunks: e.data,
            // chunks: buffer, // Now sending raw bytes
            filename: videoTransferFileName
        });
        console.log(`📡 Chunk sent: ${e.data.size} bytes`);
    } else {
        console.warn("⚠️ Empty chunk detected");
    }
    
}

export const selectSources = async (onSources: {
    screen: string
    audio: string
    id: string
    preset: 'HD' | 'SD'
},
videoElement: React.RefObject<HTMLVideoElement>
) => {
    if(onSources && onSources.screen && onSources.audio && onSources.id){
        const constraints: any = {
            audio: false,
            
            video: {
                mandatory: {
                    chromeMediaSource: 'desktop',
                    chromeMediaSourceId: onSources?.screen,
                    minWidth: onSources.preset === 'HD' ? 1920 : 1280,
                    maxWidth: onSources.preset === 'HD' ? 1920 : 1280,
                    minHeight: onSources.preset === 'HD' ? 1080 : 720,
                    maxHeight: onSources.preset === 'HD' ? 1080 : 720,
                    frameRate: 30,
                },
            }
            
        }

        userId = onSources.id

        try {

             // Creating the stream
            const stream = await navigator.mediaDevices.getUserMedia(constraints)

            // audio & webcam stream
            const audioStream = await navigator.mediaDevices.getUserMedia({
                video: false,
                audio: { deviceId: { exact: onSources.audio }},
            })

            if(videoElement && videoElement.current){
                videoElement.current.srcObject = stream
                await videoElement.current.play();
            }

            const combinedStream = new MediaStream([
                ...stream.getTracks(), 
                ...audioStream.getTracks(),
            ])

            mediaRecorder = new MediaRecorder(combinedStream,{
                mimeType: 'video/webm; codecs=vp9',
            })

            mediaRecorder.ondataavailable = onDataAvailable
                        
            mediaRecorder.onstop = stopRecording
            mediaRecorder.onerror = (e) => console.log("Recorder Error", e)

            console.log("✅ Recorder initialized and ready")
                       
            
        } catch (error) {
            console.error("Capture Failed:", error)
        }
       
    }
}