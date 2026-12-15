import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { Button } from '@wfh/shared';
import { captureFrame, compressFile } from '../photo';

type CameraState = 'starting' | 'live' | 'unavailable' | 'blocked';

interface PhotoCaptureProps {
  photo: Blob | null;
  onChange(photo: Blob | null): void;
  disabled?: boolean;
}

/** Takes the proof-of-work photo with the camera, or from a file when there is no camera or access is blocked. */
export function PhotoCapture({ photo, onChange, disabled }: PhotoCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [camera, setCamera] = useState<CameraState>('starting');
  const [error, setError] = useState<string | null>(null);
  const preview = usePreviewUrl(photo);

  // The camera runs only while there is no photo, so the light turns off after capture.
  useEffect(() => {
    if (photo) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamera('unavailable');
      return;
    }
    let stream: MediaStream | null = null;
    let cancelled = false;
    setCamera('starting');
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 } }, audio: false })
      .then((s) => {
        if (cancelled) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        if (videoRef.current) videoRef.current.srcObject = s;
        setCamera('live');
      })
      .catch((e: DOMException) => setCamera(e?.name === 'NotAllowedError' ? 'blocked' : 'unavailable'));
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [photo]);

  async function capture() {
    if (!videoRef.current) return;
    setError(null);
    try {
      onChange(await captureFrame(videoRef.current));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not take the photo');
    }
  }

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    try {
      onChange(await compressFile(file));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read the photo');
    }
  }

  const fileInput = (
    <input ref={fileRef} type="file" accept="image/*" capture="user" hidden onChange={onFile} data-testid="photo-file" />
  );

  if (photo && preview) {
    return (
      <div className="capture">
        <div className="capture-frame">
          <img src={preview} alt="Your photo" />
        </div>
        <div className="row">
          <Button variant="secondary" onClick={() => onChange(null)} disabled={disabled}>
            Retake
          </Button>
        </div>
      </div>
    );
  }

  const cameraUsable = camera === 'live' || camera === 'starting';
  return (
    <div className="capture">
      {fileInput}
      {cameraUsable ? (
        <div className="capture-frame">
          <video ref={videoRef} autoPlay playsInline muted className="mirror" aria-label="Camera preview" />
          {camera === 'starting' && <span className="capture-overlay">Starting camera</span>}
        </div>
      ) : (
        <div className="capture-frame capture-empty">
          <p>
            {camera === 'blocked'
              ? 'Camera access is blocked. Allow it in your browser settings, or upload a photo instead.'
              : 'No camera available. Upload a photo instead.'}
          </p>
        </div>
      )}
      {error && <p className="field-error" role="alert">{error}</p>}
      <div className="row">
        {cameraUsable && (
          <Button onClick={capture} disabled={disabled || camera !== 'live'}>
            Take photo
          </Button>
        )}
        <Button variant={cameraUsable ? 'ghost' : 'primary'} onClick={() => fileRef.current?.click()} disabled={disabled}>
          Upload a photo
        </Button>
      </div>
    </div>
  );
}

function usePreviewUrl(blob: Blob | null) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!blob) return setUrl(null);
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return url;
}
