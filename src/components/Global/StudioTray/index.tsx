import { onStopRecording, selectSources, startRecording, stopRecording } from '@/lib/recorder'
import { cn, resizeWindow, videoRecordingTime } from '@/lib/utils'
import { Cast, Pause, Square } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'



const StudioTray = () => {
    let initialTime = new Date()
    const initialTimeRef = useRef<number>(0)
    const [preview, setPreview] = useState(false)
    const [onTimer, setOnTimer] = useState<string>('00:00:00')
    const [count, setCount] = useState(0)
    const [recording, setRecording] = useState(false)
    const [onSources, setOnSources] = useState<
        | {
            screen: string
            id: string
            audio: string
            preset: 'HD' | 'SD'
            plan: 'PRO' | 'FREE'
        }
        | undefined
    >(undefined)

    // const timerRef = useRef(null);
    const clearTime = () => {
        // if(timerRef.current){
        //     clearInterval(timerRef.current)
        //     timerRef.current = null
        // }
        setCount(0)
        setOnTimer('00:00:00')
    }

    // const handleStopRecording =  () => {
    //     setRecording(false)
    //     onStopRecording()
    //     stopRecording()
    //     clearTime()
    // }

    // // Start recording
    // const handleStartRecording =  () => {
    //     console.log("click start")
    //     if(!onSources) return
    //     initialTimeRef.current = new Date().getTime(); // set start point
    //     setRecording(true)
    //     startRecording(onSources)
    // }

    window.ipcRenderer.on("profile-received", (event, payload) => {
        console.log(event)
        setOnSources(payload)
    })

    
    const videoElement = useRef<HTMLVideoElement | null>(null)

    useEffect(() => {
        resizeWindow(preview)
        return () => resizeWindow(preview)
    },[preview])

    useEffect(() => {
        if(onSources && onSources.screen) selectSources(onSources, videoElement)
        
        return () => {
            selectSources(onSources!, videoElement)
        }
    }, [onSources])


    useEffect(() => {
        if(!recording) return
        const recordTimeInterval = setInterval(() => {
            const time = count + (new Date().getTime() - initialTime.getTime())
            // const now = new Date().getTime();
            // const time = count + (now - initialTimeRef.current);
            setCount(time)
            const recordingTime = videoRecordingTime(time)
            if(onSources?.plan === 'FREE' && recordingTime.minute == '05'){
                setRecording(false)
                clearTime()
                onStopRecording()
                // handleStopRecording();
                return;
            }
            setOnTimer(recordingTime.length)
            if(time<=0){
                setOnTimer('00:00:00')
                clearInterval(recordTimeInterval)
            }
        }, 100)

        return () => clearInterval(recordTimeInterval);

    } ,[recording])


    return !onSources ? (
        <></>
    ): (
        <div className='flex flex-col justify-end gap-y-5 h-screen '>
            {preview && (
                <video
                    autoPlay
                    muted
                    playsInline
                    ref={videoElement}
                    className={cn('w-6/12 self-end bg-white')}
                ></video>

            )}
            <div className='flex flex-col items-center gap-2'>
                <div className='draggable w-12 h-1.5 bg-white/20 rounded-full cursor-move'/>
            
                <div className="rounded-full flex justify-around items-center h-20 w-full border-2 bg-[#171717] border-white/40 ">
                    <div
                        {...(onSources && {
                            onClick: () => {
                                console.log('Record button UI interaction');
                                if(!onSources) return
                                initialTimeRef.current = new Date().getTime(); 
                                setRecording(true)
                                startRecording(onSources)
                                // handleStartRecording();
                            },
                            // onClick: !recording ? handleStartRecording : handleStopRecording,
                        })}
                        // onClick={(e) => {
                        //     // if(!onSources) return;
                        //     e.stopPropagation();
                        //     console.log('Record button UI interaction');
                        //     !recording ? handleStartRecording() : handleStopRecording();
                        // }}
                        className={cn(
                            'non-draggable rounded-full cursor-pointer relative hover:opacity-80', recording ? 'bg-red-500 w-6 h-6' : 'bg-red-400 w-8 h-8'
                        )}
                    >
                        {recording && (
                            <span className='absolute -right-16 top-1/2 transform -translate-y-1/2 text-white'>
                                {onTimer}
                            </span>
                        )}
                    </div>

                    {!recording ? (
                        <Pause
                            className='non-draggable opacity-50'
                            size={32}
                            fill='white'
                            stroke='none'
                        />
                    ) : (
                        <Square
                            size={32}
                            className='non-draggable cursor-pointer hover:scale-110 transform transition duration-150'
                            fill='white'
                            onClick={() => {
                                setRecording(false)
                                onStopRecording()
                                stopRecording()
                                clearTime()
                            }}
                            stroke='white'
                        />
                    )}
                    <Cast
                        onClick={() => setPreview((prev) => !prev)}
                        size={32}
                        fill='white'
                        className='non-draggable cursor-pointer hover:opacity-60'
                        stroke='white'
                    />
            </div>
            </div>
        </div>
    )
}

export default StudioTray