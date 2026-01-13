'use client'

import React, { Suspense, useRef, useEffect, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Html, Stars, useFBX } from '@react-three/drei'
import * as THREE from 'three'

export default function Page() {
  return (
    <main style={{ width: '100vw', height: '100vh', overflow: 'hidden' }}>
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ position: [6, 4, 8], fov: 60 }}
      >
        <color attach="background" args={['#000000']} />
        <ambientLight intensity={0.35} />
        <directionalLight
          castShadow
          position={[5, 8, 5]}
          intensity={0.9}
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />

        <Suspense fallback={<Loader />}>
          <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade />
          <Scene />
        </Suspense>

        <OrbitControls
          enablePan={false}
          maxPolarAngle={Math.PI / 2}
          minDistance={3}
          maxDistance={25}
        />
      </Canvas>
    </main>
  )
}

function Loader() {
  return (
    <Html center>
      <div style={{ padding: 12, background: 'white', borderRadius: 8 }}>
        Laddar scen...
      </div>
    </Html>
  )
}

function Scene() {
  return (
    <>
      <Ground />
      <Avatar modelUrl="/models/Walking.fbx" />
    </>
  )
}

function Ground() {
  return (
    <mesh receiveShadow rotation-x={-Math.PI / 2}>
      <planeGeometry args={[50, 50]} />
      <meshStandardMaterial color="#999" />
    </mesh>
  )
}

// Avatar component with smooth walking, idle blending, and smooth rotation
function Avatar({ modelUrl }: { modelUrl?: string }) {
  const fbx = useFBX(modelUrl)
  const mixer = useRef<THREE.AnimationMixer>()
  const walkAction = useRef<THREE.AnimationAction>()
  const idleAction = useRef<THREE.AnimationAction>()
  const [keys, setKeys] = useState({ w: false, a: false, s: false, d: false })
  const ref = useRef<THREE.Group>(null)
  const velocity = useRef(new THREE.Vector3())

  // Handle WASD
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase()
      if (k in keys) setKeys(prev => ({ ...prev, [k]: true }))
    }
    const handleKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase()
      if (k in keys) setKeys(prev => ({ ...prev, [k]: false }))
    }
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [keys])

  // Setup animation mixer
  useEffect(() => {
    if (fbx) {
      mixer.current = new THREE.AnimationMixer(fbx)
      if (fbx.animations.length > 0) {
        walkAction.current = mixer.current.clipAction(fbx.animations[0])
        walkAction.current.loop = THREE.LoopRepeat
        walkAction.current.play()
        walkAction.current.enabled = true
        walkAction.current.weight = 0
        // Optional: Idle animation if exists
        // idleAction.current = mixer.current.clipAction(fbx.animations[1])
      }
    }
  }, [fbx])

  // Update every frame
  useFrame((state, delta) => {
    mixer.current?.update(delta)
    if (!ref.current) return

    // Calculate movement
    const speed = 5
    let moveX = 0
    let moveZ = 0
    if (keys.w) moveZ -= 1
    if (keys.s) moveZ += 1
    if (keys.a) moveX -= 1
    if (keys.d) moveX += 1

    const moving = moveX !== 0 || moveZ !== 0

    // Smooth movement
    velocity.current.lerp(new THREE.Vector3(moveX, 0, moveZ).normalize().multiplyScalar(moving ? speed : 0), 0.2)
    ref.current.position.addScaledVector(velocity.current, delta)

    // Smooth rotation toward movement direction
    if (moving) {
      const targetAngle = Math.atan2(velocity.current.x, velocity.current.z)
      ref.current.rotation.y += ((targetAngle - ref.current.rotation.y + Math.PI) % (2 * Math.PI) - Math.PI) * 0.2
    }

    // Smooth animation blending
    if (walkAction.current) {
      walkAction.current.weight = THREE.MathUtils.lerp(walkAction.current.weight, moving ? 1 : 0, 0.1)
    }
  })

  return fbx ? (
    <group ref={ref} position={[0, 0, 0]}>
      <primitive object={fbx} scale={0.01} castShadow />
    </group>
  ) : null
}
