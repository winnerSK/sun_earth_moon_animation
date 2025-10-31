import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Play, Pause, RotateCcw } from "lucide-react";

interface CelestialBody {
  name: string;
  radius: number;
  color: string;
  distance: number;
  speed: number;
  angle: number;
}

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [animationTime, setAnimationTime] = useState(0);

  // 天体参数配置
  const sun: CelestialBody = {
    name: "太阳",
    radius: 30,
    color: "#FDB813",
    distance: 0,
    speed: 0,
    angle: 0,
  };

  const earth: CelestialBody = {
    name: "地球",
    radius: 12,
    color: "#4A90E2",
    distance: 150,
    speed: 0.01,
    angle: 0,
  };

  const moon: CelestialBody = {
    name: "月亮",
    radius: 4,
    color: "#C0C0C0",
    distance: 30,
    speed: 0.1,
    angle: 0,
  };

  // 动画循环
  useEffect(() => {
    if (!isPlaying) return;

    const interval = setInterval(() => {
      setAnimationTime((prev) => prev + speed);
    }, 50);

    return () => clearInterval(interval);
  }, [isPlaying, speed]);

  // 绘制动画
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // 清空画布
    ctx.fillStyle = "#000814";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;

    // 绘制轨道
    ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
    ctx.lineWidth = 1;

    // 地球轨道
    ctx.beginPath();
    ctx.arc(centerX, centerY, earth.distance, 0, Math.PI * 2);
    ctx.stroke();

    // 计算地球位置
    const earthAngle = animationTime * earth.speed;
    const earthX = centerX + Math.cos(earthAngle) * earth.distance;
    const earthY = centerY + Math.sin(earthAngle) * earth.distance;

    // 绘制月亮轨道（相对于地球）
    ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
    ctx.beginPath();
    ctx.arc(earthX, earthY, moon.distance, 0, Math.PI * 2);
    ctx.stroke();

    // 计算月亮位置
    const moonAngle = animationTime * moon.speed;
    const moonX = earthX + Math.cos(moonAngle) * moon.distance;
    const moonY = earthY + Math.sin(moonAngle) * moon.distance;

    // 绘制太阳
    ctx.fillStyle = sun.color;
    ctx.beginPath();
    ctx.arc(centerX, centerY, sun.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(253, 184, 19, 0.3)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // 绘制地球
    ctx.fillStyle = earth.color;
    ctx.beginPath();
    ctx.arc(earthX, earthY, earth.radius, 0, Math.PI * 2);
    ctx.fill();

    // 绘制月亮
    ctx.fillStyle = moon.color;
    ctx.beginPath();
    ctx.arc(moonX, moonY, moon.radius, 0, Math.PI * 2);
    ctx.fill();

    // 绘制标签
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "14px Arial";
    ctx.textAlign = "center";
    ctx.fillText(sun.name, centerX, centerY + sun.radius + 25);
    ctx.fillText(earth.name, earthX, earthY + earth.radius + 20);
    ctx.fillText(moon.name, moonX, moonY + moon.radius + 15);
  }, [animationTime]);

  const handleReset = () => {
    setAnimationTime(0);
    setIsPlaying(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-950 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-4xl">
        <h1 className="text-4xl font-bold text-white text-center mb-2">
          太阳-地球-月亮关系动画
        </h1>
        <p className="text-gray-400 text-center mb-8">
          展示地球绕太阳公转、月亮绕地球公转的动态关系
        </p>

        {/* 画布 */}
        <div className="flex justify-center mb-8">
          <canvas
            ref={canvasRef}
            width={600}
            height={600}
            className="border-2 border-gray-600 rounded-lg shadow-2xl bg-black"
          />
        </div>

        {/* 控制面板 */}
        <div className="bg-gray-800 rounded-lg p-6 space-y-6">
          {/* 播放控制 */}
          <div className="flex gap-4 justify-center">
            <Button
              onClick={() => setIsPlaying(!isPlaying)}
              className="gap-2"
              variant="default"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-4 h-4" /> 暂停
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" /> 播放
                </>
              )}
            </Button>
            <Button
              onClick={handleReset}
              className="gap-2"
              variant="outline"
            >
              <RotateCcw className="w-4 h-4" /> 重置
            </Button>
          </div>

          {/* 速度调节 */}
          <div className="space-y-2">
            <label className="text-white text-sm font-medium">
              动画速度: {speed.toFixed(1)}x
            </label>
            <input
              type="range"
              min="0.1"
              max="3"
              step="0.1"
              value={speed}
              onChange={(e) => setSpeed(parseFloat(e.target.value))}
              className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
            />
          </div>

          {/* 信息说明 */}
          <div className="bg-gray-900 rounded p-4 text-gray-300 text-sm space-y-2">
            <p>🌞 <strong>太阳</strong>: 位于中心，黄色球体</p>
            <p>🌍 <strong>地球</strong>: 蓝色球体，绕太阳公转（周期最长）</p>
            <p>🌙 <strong>月亮</strong>: 灰色球体，绕地球公转（周期较短）</p>
            <p>✨ 白色圆圈表示轨道路径</p>
          </div>
        </div>
      </div>
    </div>
  );
}
