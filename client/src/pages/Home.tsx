import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Play, Pause, RotateCcw, Upload, Download, Trash2 } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { getLoginUrl } from "@/const";
import { Streamdown } from "streamdown";

interface CelestialBody {
  name: string;
  radius: number;
  color: string;
  distance: number;
  speed: number;
  angle: number;
}

// 时钟组件
function AnalogClock() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const radius = canvas.width / 2;
    const centerX = radius;
    const centerY = radius;

    // 清空画布
    ctx.fillStyle = "#1a1a2e";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 绘制时钟外圆
    ctx.strokeStyle = "#4A90E2";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius - 5, 0, Math.PI * 2);
    ctx.stroke();

    // 绘制时钟刻度
    ctx.strokeStyle = "#C0C0C0";
    ctx.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const angle = (i * 30 * Math.PI) / 180;
      const x1 = centerX + (radius - 15) * Math.cos(angle);
      const y1 = centerY + (radius - 15) * Math.sin(angle);
      const x2 = centerX + (radius - 5) * Math.cos(angle);
      const y2 = centerY + (radius - 5) * Math.sin(angle);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    // 绘制数字
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 12px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 1; i <= 12; i++) {
      const angle = ((i * 30 - 90) * Math.PI) / 180;
      const x = centerX + (radius - 25) * Math.cos(angle);
      const y = centerY + (radius - 25) * Math.sin(angle);
      ctx.fillText(i.toString(), x, y);
    }

    // 获取时间
    const hours = time.getHours() % 12;
    const minutes = time.getMinutes();
    const seconds = time.getSeconds();

    // 绘制秒针
    const secondAngle = ((seconds * 6 - 90) * Math.PI) / 180;
    ctx.strokeStyle = "#FF6B6B";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(
      centerX + (radius - 15) * Math.cos(secondAngle),
      centerY + (radius - 15) * Math.sin(secondAngle)
    );
    ctx.stroke();

    // 绘制分针
    const minuteAngle = ((minutes * 6 + seconds * 0.1 - 90) * Math.PI) / 180;
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(
      centerX + (radius - 30) * Math.cos(minuteAngle),
      centerY + (radius - 30) * Math.sin(minuteAngle)
    );
    ctx.stroke();

    // 绘制时针
    const hourAngle = ((hours * 30 + minutes * 0.5 - 90) * Math.PI) / 180;
    ctx.strokeStyle = "#4A90E2";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(
      centerX + (radius - 45) * Math.cos(hourAngle),
      centerY + (radius - 45) * Math.sin(hourAngle)
    );
    ctx.stroke();

    // 绘制中心圆
    ctx.fillStyle = "#4A90E2";
    ctx.beginPath();
    ctx.arc(centerX, centerY, 5, 0, Math.PI * 2);
    ctx.fill();
  }, [time]);

  return (
    <div className="flex flex-col items-center gap-3">
      <canvas
        ref={canvasRef}
        width={150}
        height={150}
        className="border-2 border-gray-600 rounded-full shadow-lg bg-gray-900"
      />
      <div className="text-center">
        <div className="text-white font-mono text-lg font-bold">
          {time.toLocaleTimeString("zh-CN")}
        </div>
        <div className="text-gray-400 text-sm">
          {time.toLocaleDateString("zh-CN")}
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [animationTime, setAnimationTime] = useState(0);
  const { user, isAuthenticated } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 文件存储相关的tRPC调用
  const { data: files = [] } = trpc.files.list.useQuery(undefined, {
    enabled: isAuthenticated,
  });
  const uploadMutation = trpc.files.upload.useMutation();
  const deleteMutation = trpc.files.delete.useMutation();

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

  // 计算周期（以动画帧数为单位）
  const earthOrbitPeriod = (2 * Math.PI) / earth.speed;
  const moonOrbitPeriod = (2 * Math.PI) / moon.speed;
  const earthRotationPeriod = earthOrbitPeriod / 365.25;
  const moonRotationPeriod = moonOrbitPeriod;

  // 计算当前进度
  const earthOrbitProgress = (animationTime % earthOrbitPeriod) / earthOrbitPeriod;
  const moonOrbitProgress = (animationTime % moonOrbitPeriod) / moonOrbitPeriod;
  const earthRotationProgress = (animationTime % earthRotationPeriod) / earthRotationPeriod;
  const moonRotationProgress = (animationTime % moonRotationPeriod) / moonRotationPeriod;

  // 计算显示的周期数
  const earthOrbitCycles = Math.floor(animationTime / earthOrbitPeriod);
  const moonOrbitCycles = Math.floor(animationTime / moonOrbitPeriod);
  const earthRotationCycles = Math.floor(animationTime / earthRotationPeriod);
  const moonRotationCycles = Math.floor(animationTime / moonRotationPeriod);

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

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const arrayBuffer = await file.arrayBuffer();
      await uploadMutation.mutateAsync({
        filename: file.name,
        content: new Uint8Array(arrayBuffer),
        mimeType: file.type,
      });
      // 重置文件输入
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (error) {
      console.error("文件上传失败:", error);
    }
  };

  const handleDownload = (fileUrl: string, filename: string) => {
    const a = document.createElement("a");
    a.href = fileUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleDelete = async (fileId: number) => {
    try {
      await deleteMutation.mutateAsync({ id: fileId });
    } catch (error) {
      console.error("文件删除失败:", error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-950 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-6xl">
        <h1 className="text-4xl font-bold text-white text-center mb-2">
          太阳-地球-月亮关系动画
        </h1>
        <p className="text-gray-400 text-center mb-8">
          展示地球绕太阳公转、月亮绕地球公转的动态关系
        </p>

        {/* 认证信息 */}
        {!isAuthenticated ? (
          <div className="bg-blue-900 border border-blue-700 rounded-lg p-4 mb-8 text-center">
            <p className="text-white mb-3">登录后可使用文件存储功能</p>
            <Button
              onClick={() => (window.location.href = getLoginUrl())}
              className="gap-2"
            >
              登录
            </Button>
          </div>
        ) : (
          <div className="bg-green-900 border border-green-700 rounded-lg p-4 mb-8 text-center">
            <p className="text-white">欢迎, {user?.name}! 您已登录</p>
          </div>
        )}

        {/* 主容器：动画、时钟和数据面板 */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-8">
          {/* 左侧：时钟 */}
          <div className="flex justify-center lg:justify-start">
            <AnalogClock />
          </div>

          {/* 中间：动画画布 */}
          <div className="lg:col-span-2 flex justify-center">
            <canvas
              ref={canvasRef}
              width={600}
              height={600}
              className="border-2 border-gray-600 rounded-lg shadow-2xl bg-black w-full max-w-md lg:max-w-full"
            />
          </div>

          {/* 右侧：实时数据面板 */}
          <div className="bg-gray-800 rounded-lg p-6 space-y-6">
            <h2 className="text-xl font-bold text-white mb-4">实时数据</h2>

            {/* 地球数据 */}
            <div className="bg-gray-900 rounded p-4 space-y-3">
              <h3 className="text-blue-400 font-semibold flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-blue-400"></div>
                地球
              </h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-400">公转周期：</span>
                  <span className="text-white font-mono">{earthOrbitCycles.toString().padStart(4, "0")} 年</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">公转进度：</span>
                  <span className="text-white font-mono">{(earthOrbitProgress * 100).toFixed(1)}%</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-blue-400 h-2 rounded-full transition-all"
                    style={{ width: `${earthOrbitProgress * 100}%` }}
                  ></div>
                </div>

                <div className="flex justify-between pt-2">
                  <span className="text-gray-400">自转周期：</span>
                  <span className="text-white font-mono">{earthRotationCycles.toString().padStart(4, "0")} 天</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">自转进度：</span>
                  <span className="text-white font-mono">{(earthRotationProgress * 100).toFixed(1)}%</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-blue-300 h-2 rounded-full transition-all"
                    style={{ width: `${earthRotationProgress * 100}%` }}
                  ></div>
                </div>
              </div>
            </div>

            {/* 月亮数据 */}
            <div className="bg-gray-900 rounded p-4 space-y-3">
              <h3 className="text-gray-300 font-semibold flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-gray-300"></div>
                月亮
              </h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-400">公转周期：</span>
                  <span className="text-white font-mono">{moonOrbitCycles.toString().padStart(4, "0")} 月</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">公转进度：</span>
                  <span className="text-white font-mono">{(moonOrbitProgress * 100).toFixed(1)}%</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-gray-300 h-2 rounded-full transition-all"
                    style={{ width: `${moonOrbitProgress * 100}%` }}
                  ></div>
                </div>

                <div className="flex justify-between pt-2">
                  <span className="text-gray-400">自转周期：</span>
                  <span className="text-white font-mono">{moonRotationCycles.toString().padStart(4, "0")} 月</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">自转进度：</span>
                  <span className="text-white font-mono">{(moonRotationProgress * 100).toFixed(1)}%</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-gray-400 h-2 rounded-full transition-all"
                    style={{ width: `${moonRotationProgress * 100}%` }}
                  ></div>
                </div>
              </div>
            </div>

            {/* 说明 */}
            <div className="bg-gray-900 rounded p-3 text-xs text-gray-400 space-y-1">
              <p>💡 <strong>提示</strong>:</p>
              <p>• 地球：1年=365.25天</p>
              <p>• 月亮：1月≈27.3天</p>
              <p>• 月亮自转与公转周期相同（潮汐锁定）</p>
            </div>
          </div>
        </div>

        {/* 控制面板 */}
        <div className="bg-gray-800 rounded-lg p-6 space-y-6">
          {/* 播放控制 */}
          <div className="flex gap-4 justify-center flex-wrap">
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

          {/* 文件存储功能 */}
          {isAuthenticated && (
            <div className="space-y-4 border-t border-gray-700 pt-6">
              <h3 className="text-white font-semibold">📁 文件存储</h3>

              {/* 文件上传 */}
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <Button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadMutation.isPending}
                  className="gap-2 w-full"
                  variant="secondary"
                >
                  <Upload className="w-4 h-4" />
                  {uploadMutation.isPending ? "上传中..." : "上传文件"}
                </Button>
              </div>

              {/* 文件列表 */}
              {files.length > 0 ? (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {files.map((file) => (
                    <div
                      key={file.id}
                      className="bg-gray-900 rounded p-3 flex items-center justify-between text-sm"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-white truncate">{file.filename}</p>
                        <p className="text-gray-400 text-xs">
                          {new Date(file.createdAt).toLocaleDateString("zh-CN")}
                        </p>
                      </div>
                      <div className="flex gap-2 ml-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDownload(file.url, file.filename)}
                          className="h-8 w-8 p-0"
                        >
                          <Download className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDelete(file.id)}
                          disabled={deleteMutation.isPending}
                          className="h-8 w-8 p-0 text-red-400 hover:text-red-300"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-400 text-sm text-center py-4">
                  还没有上传任何文件
                </p>
              )}
            </div>
          )}

          {/* 信息说明 */}
          <div className="bg-gray-900 rounded p-4 text-gray-300 text-sm space-y-2">
            <p>🌞 <strong>太阳</strong>: 位于中心，黄色球体</p>
            <p>🌍 <strong>地球</strong>: 蓝色球体，绕太阳公转（周期最长）</p>
            <p>🌙 <strong>月亮</strong>: 灰色球体，绕地球公转（周期较短）</p>
            <p>✨ 白色圆圈表示轨道路径</p>
            <p>🕐 <strong>左侧时钟</strong>: 显示当前实时时间</p>
            <p>📁 <strong>文件存储</strong>: 登录后可上传和管理文件</p>
          </div>
        </div>
      </div>
    </div>
  );
}
