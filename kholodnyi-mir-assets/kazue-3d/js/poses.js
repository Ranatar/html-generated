// Позы: клипы анимации glTF через AnimationMixer с плавным переходом.
//
// Поза в манифесте: { "id", "name", "clip", "loop"?, "floor"?, "props"?, "expression"? }.
//  - "floor": false — поза без опоры на пол (плавание): просмотрщик скрывает пол;
//  - "props": [id вещей-реквизита] — надеваются вместе с позой (CONTRACT.md, «Реквизит»);
//  - "expression": id выражения — выставляется при выборе позы (п. 2).
//    Реквизит и выражение применяет main.js (enterPose); здесь они только хранятся.
//  - без loop: клип проигрывается один раз и держит последний кадр
//    (LoopOnce + clampWhenFinished) — подходит и для клипов из одного кадра;
//  - "loop": true — зацикленный клип (например, дыхание), LoopRepeat.

import * as THREE from '../vendor/three/build/three.module.js';

export const CROSSFADE_TIME = 0.4;

export class PoseController {
  constructor(root, clips, posesSpec) {
    this.mixer = new THREE.AnimationMixer(root);
    this.clipsByName = new Map(clips.map((c) => [c.name, c]));
    this.poses = [];
    this.actions = new Map();
    this.currentId = null;
    this.listeners = [];

    for (const spec of posesSpec || []) {
      const clip = this.clipsByName.get(spec.clip);
      const pose = {
        id: spec.id,
        name: spec.name || spec.id,
        clip: spec.clip,
        loop: !!spec.loop,
        floor: spec.floor !== false,
        props: Array.isArray(spec.props) ? spec.props : [],
        expression: typeof spec.expression === 'string' ? spec.expression : null,
        available: !!clip
      };
      this.poses.push(pose);
      if (!clip) {
        console.warn(`[poses] Клип «${spec.clip}» для позы «${spec.id}» не найден в модели. Есть: ${[...this.clipsByName.keys()].join(', ') || 'ничего'}`);
        continue;
      }
      const action = this.mixer.clipAction(clip);
      // У клипа из одного кадра длительность 0 — зациклить его нельзя (деление на 0),
      // да и незачем: он и так держит позу.
      if (pose.loop && clip.duration > 0) {
        action.setLoop(THREE.LoopRepeat, Infinity);
      } else {
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
      }
      this.actions.set(pose.id, action);
    }

    if (clips.length > 0 && this.poses.length === 0) {
      console.info('[poses] В манифесте нет поз; клипы модели: ' + clips.map((c) => c.name).join(', '));
    }
  }

  /**
   * Переключает позу. instant — без перехода и сразу на последний кадр
   * (для начальной позы, чтобы модель не «вставала» при загрузке).
   */
  setPose(id, instant = false) {
    const next = this.actions.get(id);
    if (!next) return false;
    if (id === this.currentId) return true;
    const prev = this.currentId ? this.actions.get(this.currentId) : null;

    next.reset();
    next.setEffectiveTimeScale(1);
    next.setEffectiveWeight(1);
    if (instant && next.loop === THREE.LoopOnce) next.time = next.getClip().duration;
    next.play();

    if (prev && !instant) {
      next.crossFadeFrom(prev, CROSSFADE_TIME, false);
    } else if (prev) {
      prev.stop();
    }
    if (instant) this.mixer.update(0);

    this.currentId = id;
    for (const listener of this.listeners) listener(this.poses.find((p) => p.id === id));
    return true;
  }

  /** Описание позы по id (или null). */
  pose(id) {
    return this.poses.find((p) => p.id === id) || null;
  }

  /** Подписка на смену позы: listener(pose). */
  onChange(listener) {
    this.listeners.push(listener);
  }

  update(dt) {
    this.mixer.update(dt);
  }
}
