import { ShaderGradientCanvas, ShaderGradient } from '@shadergradient/react'

// 홈 화면 전용 움직이는 그라디언트. 아주 느리고 은은하게, 입자감 없이.
// 남색을 가운데(color2)에 두면 섞이며 초록빛이 돌아서 마지막(color3)에 둔다.
export default function ShaderBg() {
  return (
    <ShaderGradientCanvas
      className="shader-canvas"
      style={{ position: 'absolute', inset: 0 }}
      pixelDensity={1}
      fov={45}
      pointerEvents="none"
      lazyLoad={false}
      powerPreference="low-power"
    >
      <ShaderGradient
        control="props"
        type="plane"
        animate="on"
        uSpeed={0.14}
        uStrength={3.2}
        uDensity={1.2}
        uFrequency={5.5}
        uAmplitude={1}
        uTime={0}
        color1="#FF7A3D"
        color2="#E8475F"
        color3="#0F1B2D"
        positionX={-1.2}
        positionY={0}
        positionZ={0}
        rotationX={0}
        rotationY={10}
        rotationZ={50}
        cAzimuthAngle={180}
        cPolarAngle={90}
        cDistance={3.6}
        cameraZoom={1}
        lightType="3d"
        brightness={0.55}
        reflection={0.1}
        grain="off"
        enableTransition={false}
        wireframe={false}
      />
    </ShaderGradientCanvas>
  )
}
