import { useEffect, useState } from 'react';
import { Compass, LocateFixed, Navigation, X } from 'lucide-react';
import { CitySchedule } from '../types';

interface QiblaCompassOverlayProps {
  open: boolean;
  city: CitySchedule;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

const KAABA_LAT = 21.422487;
const KAABA_LNG = 39.826206;

const CITY_COORDS: Record<string, { lat: number; lng: number }> = {
  riyadh: { lat: 24.7136, lng: 46.6753 },
  makkah: { lat: 21.4225, lng: 39.8262 },
  cairo: { lat: 30.0444, lng: 31.2357 },
  dubai: { lat: 25.2048, lng: 55.2708 },
  amman: { lat: 31.9454, lng: 35.9284 },
};

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function toDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

function calculateQiblaBearing(lat: number, lng: number): number {
  const phi1 = toRad(lat);
  const phi2 = toRad(KAABA_LAT);
  const deltaLambda = toRad(KAABA_LNG - lng);

  const y = Math.sin(deltaLambda) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(deltaLambda);

  const bearing = (toDeg(Math.atan2(y, x)) + 360) % 360;
  return bearing;
}

function calculateDistanceKm(lat: number, lng: number): number {
  const R = 6371;
  const dLat = toRad(KAABA_LAT - lat);
  const dLng = toRad(KAABA_LNG - lng);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat)) *
      Math.cos(toRad(KAABA_LAT)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

function normalizeDelta(deg: number): number {
  let d = ((deg + 540) % 360) - 180;
  if (d < -180) d += 360;
  return d;
}

export function QiblaCompassOverlay({
  open,
  city,
  onClose,
  onNotify,
}: QiblaCompassOverlayProps) {
  const [coords, setCoords] = useState<{
    lat: number;
    lng: number;
    label: string;
  }>(() => {
    const base = CITY_COORDS[city.id] ?? CITY_COORDS.riyadh;
    return { ...base, label: city.name };
  });
  const [heading, setHeading] = useState<number>(0);
  const [sensorActive, setSensorActive] = useState(false);
  const [locating, setLocating] = useState(false);

  // Sync city coordinates when city changes (if user hasn't switched to custom GPS)
  useEffect(() => {
    const base = CITY_COORDS[city.id] ?? CITY_COORDS.riyadh;
    setCoords({ ...base, label: city.name });
  }, [city.id, city.name]);

  // Listen to device compass orientation when enabled
  useEffect(() => {
    if (!open || !sensorActive) return;

    const handleOrientation = (event: DeviceOrientationEvent) => {
      const webkitEvent = event as DeviceOrientationEvent & {
        webkitCompassHeading?: number;
      };
      if (typeof webkitEvent.webkitCompassHeading === 'number') {
        setHeading(webkitEvent.webkitCompassHeading);
      } else if (typeof event.alpha === 'number') {
        setHeading((360 - event.alpha) % 360);
      }
    };

    window.addEventListener('deviceorientation', handleOrientation, true);
    return () => {
      window.removeEventListener('deviceorientation', handleOrientation, true);
    };
  }, [open, sensorActive]);

  if (!open) return null;

  const qiblaBearing = calculateQiblaBearing(coords.lat, coords.lng);
  const distanceKm = calculateDistanceKm(coords.lat, coords.lng);
  const needleAngle = (qiblaBearing - heading + 360) % 360;
  const deltaToQibla = Math.abs(normalizeDelta(qiblaBearing - heading));
  const isAligned = deltaToQibla <= 6;

  const handleEnableCompass = async () => {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      onNotify('حساس البوصلة غير متوفر على هذا الجهاز، يمكنك استخدام الشريط اليدوي');
      return;
    }
    const orientationCtor = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof orientationCtor.requestPermission === 'function') {
      try {
        const res = await orientationCtor.requestPermission();
        if (res === 'granted') {
          setSensorActive(true);
          onNotify('تم تفعيل بوصلة الهاتف');
        } else {
          onNotify('لم يُسمح بالوصول إلى البوصلة');
        }
      } catch {
        onNotify('تعذّر تفعيل البوصلة تلقائياً');
      }
    } else {
      setSensorActive(true);
      onNotify('تم تفعيل بوصلة الهاتف');
    }
  };

  const handleUseGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      onNotify('تحديد الموقع غير مدعوم في هذا المتصفح');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: 'موقعك الحالي (GPS)',
        });
        setLocating(false);
        onNotify('تم تحديث اتجاه القبلة حسب موقعك الدقيق');
      },
      () => {
        setLocating(false);
        onNotify('تعذّر الوصول للموقع، تم الإبقاء على المدينة المختارة');
      },
      { timeout: 6000 }
    );
  };

  const ticks = Array.from({ length: 36 }, (_, i) => i * 10);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="تحديد اتجاه القبلة"
      className="absolute inset-0 z-50 flex flex-col justify-between overflow-hidden bg-[#082c22] text-white"
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-colors duration-500 ${
          isAligned
            ? 'bg-[radial-gradient(circle_at_50%_46%,rgba(34,160,118,0.42),rgba(7,39,30,0.98)_72%)]'
            : 'bg-[radial-gradient(circle_at_50%_46%,rgba(20,108,83,0.32),rgba(6,28,22,0.98)_72%)]'
        }`}
      />

      {/* Top Header */}
      <header className="relative flex items-center justify-between px-5 pt-5">
        <div>
          <h2 className="flex items-center gap-1.5 text-base font-bold text-white">
            <Compass className="h-4.5 w-4.5 text-[#f3dc9a]" aria-hidden="true" />
            <span>اتجاه القبلة</span>
          </h2>
          <p className="mt-0.5 text-[11px] text-[#c7e3d8] tabular-nums">
            {coords.label} · بُعد الكعبة ~{distanceKm.toLocaleString('en-US')} كم
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق البوصلة"
          className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white/85 transition-colors hover:bg-white/20"
        >
          <X className="h-4.5 w-4.5" aria-hidden="true" />
        </button>
      </header>

      {/* Center Compass */}
      <div className="relative flex flex-col items-center px-5">
        {/* Top Alignment Pointer */}
        <div
          className={`mb-2 flex h-7 items-center gap-1.5 rounded-full px-3 text-[11px] font-bold transition-colors ${
            isAligned
              ? 'bg-[#e4c678] text-[#093226]'
              : 'bg-white/10 text-[#f3dc9a]'
          }`}
        >
          <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {isAligned
              ? 'أنت الآن متجه نحو القبلة المشرفة'
              : `زاوية القبلة ${Math.round(qiblaBearing)}° من الشمال`}
          </span>
        </div>

        {/* Dial */}
        <div className="relative flex h-[284px] w-[284px] items-center justify-center">
          {/* Outer Glow Ring */}
          <div
            aria-hidden="true"
            className={`absolute inset-0 rounded-full border-2 transition-all duration-300 ${
              isAligned
                ? 'border-[#e4c678] shadow-[0_0_40px_rgba(228,198,120,0.45)]'
                : 'border-white/15'
            }`}
          />

          {/* Rotating Compass Rose (tracks device heading) */}
          <svg
            viewBox="0 0 280 280"
            className="h-full w-full transition-transform duration-150"
            style={{ transform: `rotate(${-heading}deg)` }}
            aria-hidden="true"
          >
            <circle
              cx="140"
              cy="140"
              r="118"
              fill="rgba(255,255,255,0.04)"
              stroke="rgba(255,255,255,0.18)"
              strokeWidth="1"
            />
            {ticks.map((deg) => {
              const isMajor = deg % 90 === 0;
              const isMid = deg % 30 === 0;
              const r1 = isMajor ? 104 : isMid ? 109 : 112;
              const r2 = 117;
              const rad = toRad(deg - 90);
              return (
                <line
                  key={deg}
                  x1={140 + r1 * Math.cos(rad)}
                  y1={140 + r1 * Math.sin(rad)}
                  x2={140 + r2 * Math.cos(rad)}
                  y2={140 + r2 * Math.sin(rad)}
                  stroke={isMajor ? '#f3dc9a' : 'rgba(255,255,255,0.35)'}
                  strokeWidth={isMajor ? 2.5 : isMid ? 1.5 : 1}
                />
              );
            })}

            {/* Cardinal letters */}
            <text
              x="140"
              y="40"
              textAnchor="middle"
              fill="#f3dc9a"
              fontSize="14"
              fontWeight="700"
            >
              ش
            </text>
            <text
              x="140"
              y="249"
              textAnchor="middle"
              fill="rgba(255,255,255,0.7)"
              fontSize="12"
              fontWeight="600"
            >
              ج
            </text>
            <text
              x="244"
              y="145"
              textAnchor="middle"
              fill="rgba(255,255,255,0.7)"
              fontSize="12"
              fontWeight="600"
            >
              شر
            </text>
            <text
              x="36"
              y="145"
              textAnchor="middle"
              fill="rgba(255,255,255,0.7)"
              fontSize="12"
              fontWeight="600"
            >
              غ
            </text>
          </svg>

          {/* Qibla Needle pointing toward Makkah */}
          <div
            className="pointer-events-none absolute inset-0 flex items-center justify-center transition-transform duration-150"
            style={{ transform: `rotate(${needleAngle}deg)` }}
          >
            <div className="relative h-full w-full">
              {/* Golden Shaft pointing up toward Kaaba */}
              <div
                className="absolute left-1/2 top-[34px] h-[106px] w-1 -translate-x-1/2 rounded-full"
                style={{
                  background: isAligned
                    ? 'linear-gradient(to top, rgba(228,198,120,0.3), #f8e5a6)'
                    : 'linear-gradient(to top, rgba(228,198,120,0.2), #d9b251)',
                }}
              />
              {/* Kaaba emblem at needle tip */}
              <div className="absolute left-1/2 top-[16px] flex h-8 w-8 -translate-x-1/2 items-center justify-center rounded-lg border-2 border-[#f3dc9a] bg-[#141a18] shadow-[0_4px_14px_rgba(228,198,120,0.5)]">
                <span
                  aria-hidden="true"
                  className="block h-2 w-full -translate-y-1 bg-[#d4ab48]"
                />
              </div>
            </div>
          </div>

          {/* Center Pivot */}
          <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full border border-[#e4c678]/60 bg-[#0d3e30] shadow-lg">
            <span className="text-[11px] font-bold text-[#f3dc9a] tabular-nums">
              {Math.round(deltaToQibla)}°
            </span>
          </div>
        </div>

        {/* Manual Rotation Slider for Desktop Testing */}
        <div className="mt-5 w-full max-w-[290px]">
          <div className="flex items-center justify-between text-[11px] text-white/75">
            <span>معاينة تدوير الهاتف</span>
            <span className="tabular-nums">{Math.round(heading)}°</span>
          </div>
          <input
            type="range"
            min={0}
            max={359}
            value={Math.round(heading)}
            onChange={(e) => {
              setSensorActive(false);
              setHeading(Number(e.target.value));
            }}
            aria-label="تدوير اتجاه البوصلة يدوياً"
            className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/20 accent-[#e4c678]"
          />
        </div>
      </div>

      {/* Bottom Controls */}
      <footer className="relative space-y-2 px-5 pb-7 pt-3">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleUseGps}
            disabled={locating}
            className="flex h-11 items-center justify-center gap-1.5 rounded-2xl bg-[#d4ab48] px-3 text-xs font-bold text-[#093226] transition-colors hover:bg-[#e1b857] disabled:opacity-60"
          >
            <LocateFixed className="h-4 w-4" aria-hidden="true" />
            <span>{locating ? 'جاري التحديد...' : 'موقعي الدقيق'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleEnableCompass()}
            className={`flex h-11 items-center justify-center gap-1.5 rounded-2xl px-3 text-xs font-bold transition-colors ${
              sensorActive
                ? 'bg-[#1f7c60] text-white ring-1 ring-[#6bc6a8]/50'
                : 'bg-white/12 text-white hover:bg-white/20'
            }`}
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span>{sensorActive ? 'البوصلة مفعّلة' : 'بوصلة الهاتف'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setHeading(Math.round(qiblaBearing))}
          className="flex h-9 w-full items-center justify-center rounded-xl text-[11px] font-medium text-[#f3dc9a]/85 hover:bg-white/10"
        >
          ضبط السهم نحو الكعبة مباشرةً
        </button>
      </footer>
    </div>
  );
}
