import type { Component } from "solid-js";
import { createSignal, createEffect, on, onMount, onCleanup, Show, For } from "solid-js";
import { generate, selectBiome, computeElevation, createSeededNoise } from "@cartographer/shared/world";
import type { GenerateParams } from "@cartographer/shared/world";
import { api, type GameStateResponse } from "./api/client";

// === App State ===
type AppPhase = "loading" | "login" | "playing";

const TILE_SIZE = 4;
const MAP_TILES = 200; // tiles visible on screen

const App: Component = () => {
  // Auth state
  const [phase, setPhase] = createSignal<AppPhase>("loading");
  const [username, setUsername] = createSignal("");
  const [password, setPassword] = createSignal("");
  const [authError, setAuthError] = createSignal("");
  const [isRegistering, setIsRegistering] = createSignal(false);

  // World config (fetched from server)
  const [worldSeed, setWorldSeed] = createSignal("");
  const [worldConfig, setWorldConfig] = createSignal<{
    noise_scale: number;
    octaves: number;
    persistence: number;
    lacunarity: number;
  } | null>(null);

  // Game state (polled from server)
  const [gameState, setGameState] = createSignal<GameStateResponse | null>(null);

  // Map state
  const [offset, setOffset] = createSignal({ x: 0, y: 0 });
  const [hoverTile, setHoverTile] = createSignal<{ x: number; y: number } | null>(null);
  const [placementMode, setPlacementMode] = createSignal(false);
  const [settlementName, setSettlementName] = createSignal("New Settlement");
  const [statusMessage, setStatusMessage] = createSignal("");

  let canvas: HTMLCanvasElement;
  let animationFrameId: number | null = null;
  let isDragging = false;
  let dragMoved = false;
  let accumulatedDeltaX = 0;
  let accumulatedDeltaY = 0;
  let pollInterval: ReturnType<typeof setInterval> | null = null;

  // === Auth ===
  async function tryAutoLogin() {
    try {
      const state = await api.game.state();
      setGameState(state);
      await loadWorldConfig();
      setPhase("playing");
    } catch {
      setPhase("login");
    }
  }

  async function loadWorldConfig() {
    const config = await api.world.config();
    setWorldSeed(config.seed);
    setWorldConfig({
      noise_scale: config.noise_scale,
      octaves: config.octaves,
      persistence: config.persistence,
      lacunarity: config.lacunarity,
    });
  }

  async function handleAuth() {
    setAuthError("");
    try {
      if (isRegistering()) {
        await api.auth.register(username(), password());
      } else {
        await api.auth.login(username(), password());
      }
      const state = await api.game.state();
      setGameState(state);
      await loadWorldConfig();
      setPhase("playing");
    } catch (e: any) {
      setAuthError(e.message || "Authentication failed");
    }
  }

  async function handleLogout() {
    await api.auth.logout();
    setGameState(null);
    setPhase("login");
    if (pollInterval) clearInterval(pollInterval);
  }

  // === Polling ===
  function startPolling() {
    if (pollInterval) clearInterval(pollInterval);
    pollInterval = setInterval(async () => {
      try {
        const state = await api.game.state();
        setGameState(state);
      } catch {
        // If unauthorized, go back to login
        setPhase("login");
        if (pollInterval) clearInterval(pollInterval);
      }
    }, 5000);
  }

  // === Settlement Placement ===
  async function handlePlaceSettlement(tileX: number, tileY: number) {
    setStatusMessage("");
    try {
      await api.settlement.place(settlementName(), tileX, tileY);
      const state = await api.game.state();
      setGameState(state);
      setPlacementMode(false);
      setStatusMessage("Settlement founded!");

      // Center map on settlement
      setOffset({ x: tileX - MAP_TILES / 2, y: tileY - MAP_TILES / 2 });
    } catch (e: any) {
      setStatusMessage(e.message || "Failed to place settlement");
    }
  }

  // === Map Rendering ===
  function renderMap() {
    if (!canvas || !worldSeed()) return;
    const config = worldConfig();
    if (!config) return;

    const grid = generate(
      config.noise_scale,
      config.octaves,
      config.persistence,
      config.lacunarity,
      1, // amplitude
      1, // frequency
      MAP_TILES,
      MAP_TILES,
      offset().x,
      offset().y,
      worldSeed(),
      canvas,
      {
        useFBM: true,
        useDomainWarping: false,
        warpIntensity: 0,
        warpScale: 1,
      }
    );

    const ctx = canvas.getContext("2d")!;

    // Draw game objects on top
    const state = gameState();
    if (state) {
      const ox = offset().x;
      const oy = offset().y;

      // Draw own settlement
      if (state.settlement) {
        const sx = (state.settlement.x - ox) * TILE_SIZE;
        const sy = (state.settlement.y - oy) * TILE_SIZE;
        if (sx >= 0 && sx < canvas.width && sy >= 0 && sy < canvas.height) {
          // Settlement marker
          ctx.fillStyle = "rgba(255, 215, 0, 0.9)";
          ctx.fillRect(sx - 6, sy - 6, 16, 16);
          ctx.strokeStyle = "#000";
          ctx.lineWidth = 1;
          ctx.strokeRect(sx - 6, sy - 6, 16, 16);

          // Label
          ctx.font = "bold 11px Arial";
          ctx.fillStyle = "#fff";
          ctx.strokeStyle = "#000";
          ctx.lineWidth = 2;
          ctx.strokeText(state.settlement.name, sx - 10, sy - 10);
          ctx.fillText(state.settlement.name, sx - 10, sy - 10);
        }
      }

      // Draw visible objects
      for (const obj of state.visible_objects) {
        const vx = (obj.x - ox) * TILE_SIZE;
        const vy = (obj.y - oy) * TILE_SIZE;
        if (vx < 0 || vx >= canvas.width || vy < 0 || vy >= canvas.height) continue;

        if (obj.type === "settlement") {
          ctx.fillStyle = "rgba(255, 80, 80, 0.9)";
          ctx.fillRect(vx - 4, vy - 4, 12, 12);
          ctx.strokeStyle = "#000";
          ctx.lineWidth = 1;
          ctx.strokeRect(vx - 4, vy - 4, 12, 12);
          if (obj.name) {
            ctx.font = "10px Arial";
            ctx.fillStyle = "#fff";
            ctx.strokeStyle = "#000";
            ctx.lineWidth = 2;
            ctx.strokeText(obj.name, vx - 8, vy - 8);
            ctx.fillText(obj.name, vx - 8, vy - 8);
          }
        } else if (obj.type === "bandit_camp") {
          ctx.fillStyle = "rgba(180, 0, 0, 0.8)";
          ctx.beginPath();
          ctx.arc(vx + 2, vy + 2, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw armies
      for (const army of state.armies) {
        const ax = (army.x - ox) * TILE_SIZE;
        const ay = (army.y - oy) * TILE_SIZE;
        if (ax < 0 || ax >= canvas.width || ay < 0 || ay >= canvas.height) continue;

        ctx.fillStyle = "rgba(0, 150, 255, 0.9)";
        ctx.beginPath();
        ctx.moveTo(ax, ay - 5);
        ctx.lineTo(ax + 5, ay + 3);
        ctx.lineTo(ax - 5, ay + 3);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Draw hover tile and placement preview
    const hover = hoverTile();
    if (hover && placementMode()) {
      const hx = (hover.x - offset().x) * TILE_SIZE;
      const hy = (hover.y - offset().y) * TILE_SIZE;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
      ctx.lineWidth = 2;
      ctx.strokeRect(hx - 2, hy - 2, TILE_SIZE + 4, TILE_SIZE + 4);

      // Show coordinates
      ctx.font = "11px Arial";
      ctx.fillStyle = "#fff";
      ctx.strokeStyle = "#000";
      ctx.lineWidth = 2;
      ctx.strokeText(`(${hover.x}, ${hover.y})`, hx + 8, hy - 4);
      ctx.fillText(`(${hover.x}, ${hover.y})`, hx + 8, hy - 4);
    }
  }

  // === Map Navigation ===
  const pressedKeys = new Set<string>();

  function updateOffset() {
    let deltaX = 0;
    let deltaY = 0;

    if (!isDragging) {
      if (pressedKeys.has("KeyW") || pressedKeys.has("ArrowUp")) deltaY -= 10;
      if (pressedKeys.has("KeyA") || pressedKeys.has("ArrowLeft")) deltaX -= 10;
      if (pressedKeys.has("KeyS") || pressedKeys.has("ArrowDown")) deltaY += 10;
      if (pressedKeys.has("KeyD") || pressedKeys.has("ArrowRight")) deltaX += 10;
    }

    if (deltaX || deltaY) {
      setOffset((prev) => ({ x: prev.x + deltaX / 5, y: prev.y + deltaY / 5 }));
    }

    if (pressedKeys.size > 0 || isDragging) {
      animationFrameId = requestAnimationFrame(updateOffset);
    } else if (animationFrameId !== null) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }
  }

  function handleKeyDown(event: KeyboardEvent) {
    // Don't capture keys when typing in inputs
    if ((event.target as HTMLElement)?.tagName === "INPUT") return;

    const navKeys = ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
    if (navKeys.includes(event.code)) {
      pressedKeys.add(event.code);
      if (animationFrameId === null) animationFrameId = requestAnimationFrame(updateOffset);
    }
  }

  function handleKeyUp(event: KeyboardEvent) {
    pressedKeys.delete(event.code);
    if (pressedKeys.size === 0 && animationFrameId !== null) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }
  }

  function handleMouseDown(event: MouseEvent) {
    isDragging = true;
    dragMoved = false;
    window.addEventListener("mousemove", handleMouseMove);
  }

  function handleMouseUp(event: MouseEvent) {
    isDragging = false;
    window.removeEventListener("mousemove", handleMouseMove);

    // Only handle click if we didn't drag
    if (!dragMoved && placementMode()) {
      const rect = canvas.getBoundingClientRect();
      const px = event.clientX - rect.left;
      const py = event.clientY - rect.top;
      const tileX = Math.floor(px / TILE_SIZE + offset().x);
      const tileY = Math.floor(py / TILE_SIZE + offset().y);
      handlePlaceSettlement(tileX, tileY);
    }
  }

  function handleMouseMove(event: MouseEvent) {
    if (isDragging) {
      dragMoved = true;
      accumulatedDeltaX += event.movementX / 5;
      accumulatedDeltaY += event.movementY / 5;
      if (animationFrameId === null) {
        animationFrameId = requestAnimationFrame(() => {
          setOffset((prev) => ({
            x: prev.x - accumulatedDeltaX,
            y: prev.y - accumulatedDeltaY,
          }));
          accumulatedDeltaX = 0;
          accumulatedDeltaY = 0;
          animationFrameId = null;
        });
      }
    }
  }

  function handleCanvasMouseMove(event: MouseEvent) {
    if (isDragging) return;
    const rect = canvas.getBoundingClientRect();
    const px = event.clientX - rect.left;
    const py = event.clientY - rect.top;
    const tileX = Math.floor(px / TILE_SIZE + offset().x);
    const tileY = Math.floor(py / TILE_SIZE + offset().y);
    setHoverTile({ x: tileX, y: tileY });
  }

  // === Effects ===
  onMount(() => {
    tryAutoLogin();
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
  });

  onCleanup(() => {
    window.removeEventListener("keydown", handleKeyDown);
    window.removeEventListener("keyup", handleKeyUp);
    if (animationFrameId !== null) cancelAnimationFrame(animationFrameId);
    if (pollInterval) clearInterval(pollInterval);
  });

  // Start polling when playing
  createEffect(() => {
    if (phase() === "playing") {
      startPolling();
      // Center on settlement if exists
      const state = gameState();
      if (state?.settlement) {
        setOffset({
          x: state.settlement.x - MAP_TILES / 2,
          y: state.settlement.y - MAP_TILES / 2,
        });
      }
    }
  });

  // Re-render map when offset or game state changes
  createEffect(
    on([offset, gameState, worldSeed, worldConfig], () => {
      renderMap();
    }, { defer: true })
  );

  // === Render ===
  return (
    <>
      {/* Loading */}
      <Show when={phase() === "loading"}>
        <div style={{ display: "flex", "justify-content": "center", "align-items": "center", height: "100vh" }}>
          <p style={{ "font-size": "1.5rem", color: "#666" }}>Loading...</p>
        </div>
      </Show>

      {/* Login */}
      <Show when={phase() === "login"}>
        <div style={{
          display: "flex", "justify-content": "center", "align-items": "center",
          height: "100vh", "flex-direction": "column", gap: "16px",
          background: "#1a1a2e", color: "#eee",
        }}>
          <h1 style={{ "font-size": "3rem", "font-weight": "bold", "margin-bottom": "1rem", color: "#e0c97f" }}>
            Cartographer
          </h1>
          <div style={{
            background: "#16213e", padding: "32px", "border-radius": "8px",
            "min-width": "320px", "box-shadow": "0 4px 20px rgba(0,0,0,0.5)",
          }}>
            <h2 style={{ "margin-bottom": "20px", "text-align": "center" }}>
              {isRegistering() ? "Register" : "Login"}
            </h2>
            <Show when={authError()}>
              <p style={{ color: "#ff6b6b", "margin-bottom": "12px", "font-size": "14px" }}>{authError()}</p>
            </Show>
            <div style={{ "margin-bottom": "12px" }}>
              <label style={{ display: "block", "margin-bottom": "4px", "font-size": "14px" }}>Username</label>
              <input
                type="text"
                value={username()}
                onInput={(e) => setUsername(e.currentTarget.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAuth()}
                style={{
                  width: "100%", padding: "8px", "border-radius": "4px",
                  border: "1px solid #333", background: "#0f3460", color: "#eee",
                  "box-sizing": "border-box",
                }}
              />
            </div>
            <div style={{ "margin-bottom": "16px" }}>
              <label style={{ display: "block", "margin-bottom": "4px", "font-size": "14px" }}>Password</label>
              <input
                type="password"
                value={password()}
                onInput={(e) => setPassword(e.currentTarget.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAuth()}
                style={{
                  width: "100%", padding: "8px", "border-radius": "4px",
                  border: "1px solid #333", background: "#0f3460", color: "#eee",
                  "box-sizing": "border-box",
                }}
              />
            </div>
            <button
              onClick={handleAuth}
              style={{
                width: "100%", padding: "10px", "border-radius": "4px",
                border: "none", background: "#e0c97f", color: "#1a1a2e",
                "font-weight": "bold", cursor: "pointer", "font-size": "16px",
              }}
            >
              {isRegistering() ? "Register" : "Login"}
            </button>
            <p
              style={{ "text-align": "center", "margin-top": "12px", "font-size": "13px", cursor: "pointer", color: "#aaa" }}
              onClick={() => { setIsRegistering(!isRegistering()); setAuthError(""); }}
            >
              {isRegistering() ? "Already have an account? Login" : "Need an account? Register"}
            </p>
          </div>
        </div>
      </Show>

      {/* Game */}
      <Show when={phase() === "playing"}>
        <div style={{ display: "flex", height: "100vh", background: "#111", color: "#eee", overflow: "hidden" }}>
          {/* Sidebar */}
          <div style={{
            width: "280px", "min-width": "280px", padding: "12px",
            background: "#1a1a2e", "overflow-y": "auto", "border-right": "1px solid #333",
          }}>
            {/* Player info */}
            <div style={{ "margin-bottom": "16px", "padding-bottom": "12px", "border-bottom": "1px solid #333" }}>
              <div style={{ display: "flex", "justify-content": "space-between", "align-items": "center" }}>
                <span style={{ "font-weight": "bold", color: "#e0c97f" }}>
                  {gameState()?.player.username}
                </span>
                <button
                  onClick={handleLogout}
                  style={{
                    padding: "4px 8px", "font-size": "11px", background: "#333",
                    color: "#aaa", border: "none", "border-radius": "3px", cursor: "pointer",
                  }}
                >
                  Logout
                </button>
              </div>
              <div style={{ "font-size": "12px", color: "#888", "margin-top": "4px" }}>
                XP: {gameState()?.player.progression_points || 0}
              </div>
            </div>

            {/* No settlement - placement mode */}
            <Show when={!gameState()?.settlement}>
              <div style={{ "text-align": "center", padding: "20px 0" }}>
                <h3 style={{ color: "#e0c97f", "margin-bottom": "12px" }}>Found Your Settlement</h3>
                <p style={{ "font-size": "13px", color: "#aaa", "margin-bottom": "16px", "line-height": "1.4" }}>
                  Your settlers have fled their homeland. Choose a location on the map to build your new home.
                  Settle on grass or sand tiles, away from other settlements.
                </p>
                <div style={{ "margin-bottom": "12px" }}>
                  <label style={{ display: "block", "font-size": "12px", "margin-bottom": "4px" }}>Settlement Name</label>
                  <input
                    type="text"
                    value={settlementName()}
                    onInput={(e) => setSettlementName(e.currentTarget.value)}
                    style={{
                      width: "100%", padding: "6px", "border-radius": "4px",
                      border: "1px solid #333", background: "#0f3460", color: "#eee",
                      "box-sizing": "border-box",
                    }}
                  />
                </div>
                <button
                  onClick={() => setPlacementMode(!placementMode())}
                  style={{
                    width: "100%", padding: "10px", "border-radius": "4px",
                    border: "none",
                    background: placementMode() ? "#c0392b" : "#27ae60",
                    color: "#fff", "font-weight": "bold", cursor: "pointer",
                  }}
                >
                  {placementMode() ? "Cancel Placement" : "Choose Location"}
                </button>
              </div>
            </Show>

            {/* Has settlement - show info */}
            <Show when={gameState()?.settlement}>
              {/* Settlement name */}
              <h3 style={{ color: "#e0c97f", "margin-bottom": "8px" }}>
                {gameState()!.settlement!.name}
              </h3>
              <div style={{ "font-size": "11px", color: "#666", "margin-bottom": "12px" }}>
                Location: ({gameState()!.settlement!.x}, {gameState()!.settlement!.y})
              </div>

              {/* Resources */}
              <Show when={gameState()?.resources}>
                <div style={{ "margin-bottom": "16px" }}>
                  <h4 style={{ "font-size": "13px", color: "#aaa", "margin-bottom": "6px", "text-transform": "uppercase", "letter-spacing": "1px" }}>
                    Resources
                  </h4>
                  <div style={{ display: "grid", "grid-template-columns": "1fr 1fr", gap: "4px", "font-size": "13px" }}>
                    <ResourceRow label="Wood" value={gameState()!.resources!.wood} color="#8B4513" />
                    <ResourceRow label="Stone" value={gameState()!.resources!.stone} color="#888" />
                    <ResourceRow label="Food" value={gameState()!.resources!.food} color="#2ecc71" />
                    <ResourceRow label="Iron" value={gameState()!.resources!.iron_ore} color="#95a5a6" />
                    <ResourceRow label="Leather" value={gameState()!.resources!.leather} color="#d4a574" />
                    <ResourceRow label="Planks" value={gameState()!.resources!.planks} color="#CD853F" />
                    <ResourceRow label="Bars" value={gameState()!.resources!.iron_bars} color="#bdc3c7" />
                    <ResourceRow label="Weapons" value={gameState()!.resources!.weapons} color="#e74c3c" />
                    <ResourceRow label="Armor" value={gameState()!.resources!.armor} color="#3498db" />
                    <ResourceRow label="Bread" value={gameState()!.resources!.bread} color="#f39c12" />
                  </div>
                  <div style={{ "font-size": "11px", color: "#666", "margin-top": "4px" }}>
                    Storage: {
                      Object.entries(gameState()!.resources!)
                        .filter(([k]) => k !== 'settlement_id' && k !== 'storage_capacity')
                        .reduce((sum, [, v]) => sum + (v as number), 0)
                    } / {gameState()!.resources!.storage_capacity}
                  </div>
                </div>
              </Show>

              {/* Settlers */}
              <div style={{ "margin-bottom": "16px" }}>
                <h4 style={{ "font-size": "13px", color: "#aaa", "margin-bottom": "6px", "text-transform": "uppercase", "letter-spacing": "1px" }}>
                  Settlers ({gameState()?.settlers.length || 0})
                </h4>
                <For each={gameState()?.settlers || []}>
                  {(settler) => (
                    <div style={{
                      padding: "6px 8px", "margin-bottom": "4px", background: "#16213e",
                      "border-radius": "4px", "font-size": "12px",
                    }}>
                      <div style={{ display: "flex", "justify-content": "space-between" }}>
                        <span style={{ "font-weight": "bold" }}>{settler.name}</span>
                        <span style={{ color: "#888" }}>Age {settler.age}</span>
                      </div>
                      <div style={{ color: "#888", "margin-top": "2px" }}>
                        Task: <span style={{ color: settler.task === "idle" ? "#e0c97f" : "#2ecc71" }}>{settler.task}</span>
                        {" | "}HP: {settler.health} | Morale: {settler.morale}
                      </div>
                      <div style={{ color: "#666", "margin-top": "2px", "font-size": "11px" }}>
                        F:{settler.skill_farming} W:{settler.skill_woodcutting} M:{settler.skill_mining} B:{settler.skill_building} C:{settler.skill_fighting}
                      </div>
                    </div>
                  )}
                </For>
              </div>

              {/* Buildings */}
              <div style={{ "margin-bottom": "16px" }}>
                <h4 style={{ "font-size": "13px", color: "#aaa", "margin-bottom": "6px", "text-transform": "uppercase", "letter-spacing": "1px" }}>
                  Buildings ({gameState()?.buildings.length || 0})
                </h4>
                <For each={gameState()?.buildings || []}>
                  {(building) => (
                    <div style={{
                      padding: "4px 8px", "margin-bottom": "2px", background: "#16213e",
                      "border-radius": "4px", "font-size": "12px",
                      display: "flex", "justify-content": "space-between",
                    }}>
                      <span>{building.type.replace(/_/g, " ")}</span>
                      <span style={{ color: building.status === "complete" ? "#2ecc71" : "#f39c12" }}>
                        {building.status}
                      </span>
                    </div>
                  )}
                </For>
              </div>
            </Show>

            {/* Status message */}
            <Show when={statusMessage()}>
              <div style={{
                padding: "8px", "margin-top": "8px", background: "#0f3460",
                "border-radius": "4px", "font-size": "13px", color: "#e0c97f",
              }}>
                {statusMessage()}
              </div>
            </Show>
          </div>

          {/* Map */}
          <div style={{ flex: 1, position: "relative", overflow: "hidden" }}>
            <canvas
              ref={(el) => (canvas = el)}
              onMouseDown={handleMouseDown}
              onMouseUp={handleMouseUp}
              onMouseMove={handleCanvasMouseMove}
              style={{ cursor: placementMode() ? "crosshair" : isDragging ? "grabbing" : "grab" }}
            />

            {/* Placement mode indicator */}
            <Show when={placementMode()}>
              <div style={{
                position: "absolute", top: "12px", left: "50%", transform: "translateX(-50%)",
                padding: "8px 20px", background: "rgba(39, 174, 96, 0.9)", "border-radius": "4px",
                "font-weight": "bold", "font-size": "14px", color: "#fff",
              }}>
                Click on the map to place your settlement
              </div>
            </Show>

            {/* Tile info */}
            <Show when={hoverTile()}>
              <div style={{
                position: "absolute", bottom: "12px", left: "12px",
                padding: "6px 12px", background: "rgba(0,0,0,0.7)", "border-radius": "4px",
                "font-size": "12px", color: "#eee",
              }}>
                Tile: ({hoverTile()!.x}, {hoverTile()!.y})
              </div>
            </Show>
          </div>
        </div>
      </Show>
    </>
  );
};

// Helper component for resource display
function ResourceRow(props: { label: string; value: number; color: string }) {
  return (
    <div style={{ display: "flex", "justify-content": "space-between", padding: "2px 4px" }}>
      <span>
        <span style={{ display: "inline-block", width: "8px", height: "8px", background: props.color, "border-radius": "2px", "margin-right": "4px" }}></span>
        {props.label}
      </span>
      <span style={{ "font-weight": "bold" }}>{props.value}</span>
    </div>
  );
}

export default App;
