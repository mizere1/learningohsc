import React, { useEffect, useRef, useState } from 'react';

// Type declarations for global YouTube API
declare global {
  interface Window {
    onYouTubeIframeAPIReady?: () => void;
    YT?: {
      Player: new (elementOrId: HTMLElement | string, options: any) => any;
    };
  }
}

interface YouTubePlayerProps {
  videoId: string;
}

// Global state to ensure the API script is loaded only once
let isApiLoading = false;
const apiReadyQueue: (() => void)[] = [];

const loadYouTubeAPI = (): Promise<void> => {
  return new Promise<void>((resolve) => {
    if (window.YT && window.YT.Player) {
      return resolve();
    }

    apiReadyQueue.push(resolve);

    if (!isApiLoading) {
      isApiLoading = true;
      window.onYouTubeIframeAPIReady = () => {
        isApiLoading = false;
        while (apiReadyQueue.length) {
            apiReadyQueue.shift()?.();
        }
      };
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(tag);
    }
  });
};

const YouTubePlayer: React.FC<YouTubePlayerProps> = ({ videoId }) => {
  const playerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    let player: any;

    loadYouTubeAPI().then(() => {
      if (!playerRef.current) return;

      player = new window.YT.Player(playerRef.current, {
        videoId,
        width: '100%',
        height: '100%',
        playerVars: {
          autoplay: 1,
          origin: window.location.origin,
        },
        events: {
          'onError': (event: any) => {
            console.error('YouTube Player Error:', event.data);
            // Error codes 101 and 150 are duplicates and relate to embedding disabled by owner
            // This is often the root cause of what users see as "Error 153"
            let errorMessage = 'This video cannot be played. The owner may have disabled embedding for external sites.';
            if (event.data === 101 || event.data === 150) {
              errorMessage = 'The owner of this video has disabled embedding on other websites.';
            }
            setError(errorMessage);
          }
        }
      });
    });

    return () => {
      player?.destroy();
    };
  }, [videoId]);

  if (error) {
    return (
      <div className="w-full h-full bg-black flex flex-col items-center justify-center text-white p-4 text-center">
        <p className="font-semibold mb-4">{error}</p>
        <a
          href={`https://www.youtube.com/watch?v=${videoId}`}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded"
        >
          Watch on YouTube
        </a>
      </div>
    );
  }

  return <div ref={playerRef} className="w-full h-full" />;
};

export default YouTubePlayer;
