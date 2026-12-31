using System.Collections.Generic;
using UnityEngine;

public class PortSoleilGame : MonoBehaviour
{
    private sealed class DroneState
    {
        public GameObject Object;
        public Vector3 Home;
        public float Health = 60f;
        public float Phase;
        public float AttackCooldown = 2f;
        public bool Alive = true;
    }

    private sealed class NpcState
    {
        public GameObject Object;
        public bool Police;
        public bool Dead;
        public float DecisionTimer;
        public Vector3 Wander = Vector3.forward;
    }

    private sealed class VehicleState
    {
        public GameObject Object;
        public float Speed;
        public float Heading;
        public bool AI;
        public NpcState Driver;
    }

    private readonly List<DroneState> drones = new List<DroneState>();
    private readonly List<NpcState> npcs = new List<NpcState>();
    private readonly List<VehicleState> vehicles = new List<VehicleState>();
    private readonly Dictionary<GameObject, DroneState> droneLookup = new Dictionary<GameObject, DroneState>();
    private readonly Dictionary<GameObject, NpcState> npcLookup = new Dictionary<GameObject, NpcState>();
    private readonly List<Vector3> sleepPoints = new List<Vector3>();
    private readonly List<Vector3> viewPoints = new List<Vector3>();
    private readonly System.Random random = new System.Random(4848);

    private Camera playerCamera;
    private GameObject playerBody;
    private CharacterController playerController;
    private GameObject drivingVehicle;
    private Light sun;
    private Light flashlight;
    private float yaw;
    private float pitch;
    private float verticalVelocity;
    private float health = 100f;
    private int ammo = 24;
    private int money = 250;
    private int kills;
    private bool playing = true;
    private bool flashlightOn;
    private bool viewReward;
    private float timeOfDay = 16f;
    private float toastTime;
    private string toast = "Bienvenue à Port-Soleil";

    private static Vector3 V(float x, float y, float z)
    {
        return new Vector3(x, y, z);
    }

    private float Rand(float min, float max)
    {
        return (float)(random.NextDouble() * (max - min) + min);
    }

    private void Start()
    {
        Cursor.lockState = CursorLockMode.Locked;
        Cursor.visible = false;
        BuildWorld();
        BuildPlayer();
        SpawnEntities();
    }

    private GameObject Box(string name, Vector3 position, Vector3 scale, Color color, bool solid = true)
    {
        GameObject gameObject = GameObject.CreatePrimitive(PrimitiveType.Cube);
        gameObject.name = name;
        gameObject.transform.position = position;
        gameObject.transform.localScale = scale;
        Renderer renderer = gameObject.GetComponent<Renderer>();
        if (renderer != null)
        {
            renderer.material.color = color;
        }
        Collider collider = gameObject.GetComponent<Collider>();
        if (collider != null)
        {
            collider.enabled = solid;
        }
        return gameObject;
    }

    private GameObject Sphere(string name, Vector3 position, float radius, Color color, bool solid = false)
    {
        GameObject gameObject = GameObject.CreatePrimitive(PrimitiveType.Sphere);
        gameObject.name = name;
        gameObject.transform.position = position;
        gameObject.transform.localScale = V(radius * 2f, radius * 2f, radius * 2f);
        Renderer renderer = gameObject.GetComponent<Renderer>();
        if (renderer != null)
        {
            renderer.material.color = color;
        }
        Collider collider = gameObject.GetComponent<Collider>();
        if (collider != null)
        {
            collider.enabled = solid;
        }
        return gameObject;
    }

    private GameObject Cylinder(string name, Vector3 position, float radius, float height, Color color, bool solid = true)
    {
        GameObject gameObject = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
        gameObject.name = name;
        gameObject.transform.position = position;
        gameObject.transform.localScale = V(radius * 2f, height, radius * 2f);
        Renderer renderer = gameObject.GetComponent<Renderer>();
        if (renderer != null)
        {
            renderer.material.color = color;
        }
        Collider collider = gameObject.GetComponent<Collider>();
        if (collider != null)
        {
            collider.enabled = solid;
        }
        return gameObject;
    }

    private void BuildWorld()
    {
        Color ground = new Color(0.39f, 0.44f, 0.35f);
        Color road = new Color(0.20f, 0.25f, 0.27f);
        Box("Sol", V(0, -0.1f, 0), V(560, 0.2f, 560), ground, true);
        Box("Mer", V(-330, -0.05f, 0), V(220, 0.05f, 620), new Color(0.18f, 0.36f, 0.40f), false);
        Box("Plage", V(-211, 0.02f, 0), V(38, 0.08f, 620), new Color(0.72f, 0.60f, 0.40f), false);
        Box("Limite coast", V(-222.5f, 2, 0), V(35, 4, 620), concrete, true);
        float[] roadsX = { -80f, 0f, 80f, 160f };
        foreach (float x in roadsX)
        {
            Box("Trottoir", V(x, 0.02f, 0), V(18, 0.04f, 560), concrete, false);
            Box("Route", V(x, 0.05f, 0), V(12, 0.05f, 560), road, false);
            for (int z = -260; z <= 260; z += 24)
            {
                Box("Ligne", V(x, 0.09f, z), V(0.18f, 0.025f, 7), Color.white, false);
            }
        }
        float[] roadsZ = { -120f, -40f, 40f, 120f, 200f };
        foreach (float z in roadsZ)
        {
            Box("Trottoir", V(0, 0.025f, z), V(560, 0.04f, 18), concrete, false);
            Box("Route", V(0, 0.055f, z), V(560, 0.05f, 12), road, false);
            for (int x = -260; x <= 260; x += 24)
            {
                Box("Ligne", V(x, 0.09f, z), V(7, 0.025f, 0.18f), Color.white, false);
            }
        }

        Building(V(-165, 0, 0), V(38, 12, 28));
        Building(V(-140, 0, 160), V(24, 8, 18));
        Building(V(-40, 0, 160), V(28, 10, 20));
        Building(V(-140, 0, 240), V(22, 7, 16));
        Building(V(40, 0, 0), V(20, 22, 18));
        Building(V(120, 0, 0), V(22, 16, 20));
        Building(V(40, 0, 80), V(24, 18, 20));
        Building(V(120, 0, 80), V(18, 12, 18));
        Building(V(210, 0, 0), V(26, 14, 22));
        Building(V(210, 0, 80), V(20, 10, 20), true);
        Building(V(120, 0, -80), V(24, 12, 18));
        Building(V(210, 0, -80), V(22, 9, 18));
        Building(V(40, 0, 160), V(18, 7, 16), true);
        Building(V(120, 0, 160), V(20, 8, 16), true);
        Building(V(40, 0, 240), V(18, 7, 16), true);
        Building(V(-40, 0, 240), V(22, 8, 18));
        Building(V(210, 0, 160), V(24, 12, 18));
        Building(V(210, 0, 240), V(20, 10, 18));
        Building(V(120, 0, 240), V(22, 9, 18));
        Building(V(-140, 0, -200), V(22, 7, 16), true);
        Building(V(-40, 0, -220), V(20, 8, 16));
        Building(V(40, 0, -200), V(24, 10, 18), true);
        Building(V(120, 0, -200), V(20, 8, 16), true);
        Building(V(210, 0, -200), V(18, 7, 16));
        Building(V(210, 0, -160), V(18, 7, 16), true);

        foreach (Vector3 crate in new[] { V(-177, 0.7f, -8), V(-171, 0.7f, -5), V(-155, 0.7f, 8), V(-185, 0.7f, 8), V(45, 0.7f, 4) })
        {
            Box("Caisse", crate, V(1.4f, 1.4f, 1.4f), new Color(0.54f, 0.30f, 0.18f), true);
        }
        foreach (Vector3 tree in new[] { V(-195, 0, 80), V(-110, 0, 80), V(20, 0, 130), V(140, 0, 130), V(-100, 0, -100), V(20, 0, -100), V(140, 0, -100), V(250, 0, 100) })
        {
            Tree(tree);
        }
        foreach (Vector3 lightPosition in new[] { V(-72, 0, 48), V(8, 0, 48), V(88, 0, 48), V(168, 0, 48), V(-72, 0, 128) })
        {
            StreetLight(lightPosition);
        }
        foreach (Vector3 boat in new[] { V(-275, 0.4f, -100), V(-300, 0.4f, 5), V(-325, 0.4f, 110) })
        {
            Box("Bateau", boat, V(3.2f, 0.7f, 7), new Color(0.54f, 0.30f, 0.18f), false);
            Box("Cabine", boat + V(0, 1.1f, -0.5f), V(2.1f, 1.3f, 2.4f), Color.white, false);
        }
        viewPoints.Add(V(220, 0, -220));
        Box("Point de vue", V(220, 0.2f, -220), V(12, 0.4f, 12), concrete, true);

        GameObject sunObject = new GameObject("Soleil");
        sun = sunObject.AddComponent<Light>();
        sun.type = LightType.Directional;
        sun.transform.rotation = Quaternion.Euler(35, -30, 0);
        sun.intensity = 1.1f;
        RenderSettings.ambientIntensity = 0.45f;
        RenderSettings.fog = true;
        RenderSettings.fogColor = new Color(0.55f, 0.52f, 0.50f);
    }

    private void Building(Vector3 center, Vector3 size, bool house = false)
    {
        float width = size.x;
        float height = size.y;
        float depth = size.z;
        Color wall = ((int)Mathf.Abs(center.x + center.z)) % 2 == 0 ? brickColor : concreteColor;
        Box("Plancher", center + V(0, 0.09f, 0), V(width, 0.18f, depth), concreteColor, false);
        Box("Mur arrière", center + V(0, height / 2, -depth / 2), V(width, height, 0.4f), wall, true);
        Box("Mur gauche", center + V(-width / 2, height / 2, 0), V(0.4f, height, depth), wall, true);
        Box("Mur droit", center + V(width / 2, height / 2, 0), V(0.4f, height, depth), wall, true);
        float sideWidth = (width - 2.6f) / 2;
        Box("Façade gauche", center + V(-width / 2 + sideWidth / 2, height / 2, depth / 2), V(sideWidth, height, 0.4f), wall, true);
        Box("Façade droite", center + V(width / 2 - sideWidth / 2, height / 2, depth / 2), V(sideWidth, height, 0.4f), wall, true);
        Box("Toit", center + V(0, height + 0.14f, 0), V(width + 0.5f, 0.28f, depth + 0.5f), new Color(0.12f, 0.16f, 0.18f), false);
        if (house)
        {
            Vector3 bed = center + V(-width * 0.22f, 0, -depth * 0.15f);
            sleepPoints.Add(bed);
            Box("Lit", bed + V(0, 0.42f, 0), V(2.3f, 0.45f, 4.2f), new Color(0.20f, 0.27f, 0.25f), false);
            Box("Oreiller", bed + V(0, 0.75f, -1.25f), V(1.8f, 0.18f, 1.1f), Color.white, false);
        }
    }

    private readonly Color brickColor = new Color(0.55f, 0.31f, 0.23f);
    private readonly Color concreteColor = new Color(0.55f, 0.55f, 0.51f);

    private void Tree(Vector3 position)
    {
        Cylinder("Tronc", position + V(0, 1.9f, 0), 0.3f, 3.8f, new Color(0.54f, 0.30f, 0.18f), true);
        Sphere("Feuillage", position + V(0, 4.2f, 0), 1.5f, new Color(0.28f, 0.39f, 0.29f), false);
        Sphere("Feuillage", position + V(0.5f, 4.8f, 0.2f), 1.2f, new Color(0.28f, 0.39f, 0.29f), false);
    }

    private void StreetLight(Vector3 position)
    {
        Cylinder("Lampadaire", position + V(0, 3.25f, 0), 0.11f, 6.5f, new Color(0.12f, 0.16f, 0.18f), false);
        GameObject lightObject = new GameObject("Lumière de rue");
        lightObject.transform.position = position + V(1.5f, 5.8f, 0);
        Light light = lightObject.AddComponent<Light>();
        light.type = LightType.Point;
        light.range = 18f;
        light.intensity = 1.1f;
        light.color = new Color(1f, 0.76f, 0.48f);
    }

    private void BuildPlayer()
    {
        playerBody = new GameObject("Joueur");
        playerBody.transform.position = V(-165, 0.1f, 8);
        playerController = playerBody.AddComponent<CharacterController>();
        playerController.height = 1.8f;
        playerController.radius = 0.35f;
        playerController.center = V(0, 0.9f, 0);

        GameObject cameraObject = new GameObject("Camera FPS");
        playerCamera = cameraObject.AddComponent<Camera>();
        playerCamera.tag = "MainCamera";
        playerCamera.fieldOfView = 72f;
        playerCamera.nearClipPlane = 0.05f;
        playerCamera.farClipPlane = 700f;

        GameObject flashlightObject = new GameObject("Lampe");
        flashlightObject.transform.SetParent(playerCamera.transform, false);
        flashlightObject.transform.localPosition = V(0.18f, -0.08f, 0);
        flashlight = flashlightObject.AddComponent<Light>();
        flashlight.type = LightType.Spot;
        flashlight.spotAngle = 35f;
        flashlight.range = 38f;
        flashlight.intensity = 0f;
    }

    private void SpawnEntities()
    {
        foreach (Vector3 position in new[] { V(-165, 4.5f, -5), V(-154, 5.2f, 4), V(-176, 4.1f, 7) })
        {
            SpawnDrone(position);
        }
        SpawnVehicle(V(-145, 0.55f, 9), false);
        SpawnVehicle(V(-151, 0.55f, -8), false);
        SpawnVehicle(V(-178, 0.55f, 19), false);
        SpawnVehicle(V(-157, 0.55f, 18), false);
        SpawnVehicle(V(0, 0.55f, 40), true);
        SpawnVehicle(V(80, 0.55f, -40), true);
        SpawnVehicle(V(-80, 0.55f, 120), true);
        SpawnVehicle(V(160, 0.55f, 40), true);
        SpawnVehicle(V(80, 0.55f, 200), true);
        SpawnVehicle(V(0, 0.55f, -40), true, true);
        SpawnVehicle(V(160, 0.55f, 120), true, true);
        SpawnVehicle(V(80, 0.55f, 40), false);
        SpawnVehicle(V(-80, 0.55f, -120), false);
        SpawnVehicle(V(160, 0.55f, -120), false);
        foreach (Vector3 position in new[] { V(-75, 0, 30), V(-5, 0, 50), V(75, 0, 30), V(155, 0, 50), V(-75, 0, 110), V(5, 0, 130), V(85, 0, 110), V(155, 0, 130), V(-75, 0, -30), V(5, 0, -50), V(85, 0, -30), V(155, 0, -50), V(20, 0, 170), V(75, 0, 190), V(-90, 0, -190), V(50, 0, -190) })
        {
            SpawnNpc(position, false);
        }
    }

    private void SpawnDrone(Vector3 position)
    {
        GameObject gameObject = Box("Drone", position, V(1.2f, 0.5f, 1), new Color(0.12f, 0.16f, 0.18f), true);
        DroneState state = new DroneState();
        state.Object = gameObject;
        state.Home = position;
        state.Phase = Rand(0, 6.28f);
        drones.Add(state);
        droneLookup.Add(gameObject, state);
    }

    private NpcState SpawnNpc(Vector3 position, bool police)
    {
        GameObject gameObject = GameObject.CreatePrimitive(PrimitiveType.Capsule);
        gameObject.name = police ? "Policier" : "Habitant";
        gameObject.transform.position = V(position.x, 0.9f, position.z);
        gameObject.transform.localScale = V(0.7f, 0.9f, 0.7f);
        Renderer renderer = gameObject.GetComponent<Renderer>();
        if (renderer != null)
        {
            renderer.material.color = police ? new Color(0.15f, 0.24f, 0.32f) : new Color(0.60f, 0.40f, 0.31f);
        }
        NpcState state = new NpcState();
        state.Object = gameObject;
        state.Police = police;
        state.DecisionTimer = Rand(0, 4);
        npcs.Add(state);
        npcLookup.Add(gameObject, state);
        return state;
    }

    private VehicleState SpawnVehicle(Vector3 position, bool ai, bool police = false)
    {
        Color color = police ? new Color(0.15f, 0.24f, 0.35f) : new Color(0.45f, 0.40f, 0.29f);
        GameObject gameObject = Box("Véhicule", position, V(1.8f, 0.65f, 4.2f), color, true);
        Box("Cabine véhicule", position + V(0, 0.55f, -0.15f), V(1.5f, 0.62f, 1.9f), color, false);
        VehicleState state = new VehicleState();
        state.Object = gameObject;
        state.AI = ai;
        state.Heading = Rand(0, 360);
        gameObject.transform.rotation = Quaternion.Euler(0, state.Heading, 0);
        vehicles.Add(state);
        if (ai)
        {
            state.Driver = SpawnNpc(position, police);
            state.Driver.Object.SetActive(false);
        }
        return state;
    }

    private void Update()
    {
        if (Input.GetKeyDown(KeyCode.Escape))
        {
            playing = !playing;
            Cursor.lockState = playing ? CursorLockMode.Locked : CursorLockMode.None;
            Cursor.visible = !playing;
        }
        if (!playing)
        {
            return;
        }
        float delta = Time.deltaTime;
        timeOfDay = (timeOfDay + delta * 0.008f) % 24f;
        UpdateSun();
        if (Input.GetKeyDown(KeyCode.E))
        {
            Interact();
        }
        if (Input.GetKeyDown(KeyCode.R))
        {
            ammo = 24;
        }
        if (Input.GetKeyDown(KeyCode.F) && drivingVehicle == null)
        {
            flashlightOn = !flashlightOn;
            flashlight.intensity = flashlightOn ? 2f : 0f;
        }
        if (Input.GetKeyDown(KeyCode.F5))
        {
            SaveGame();
        }
        if (Input.GetKeyDown(KeyCode.F9))
        {
            LoadGame();
        }
        if (Input.GetMouseButtonDown(0))
        {
            Shoot();
        }
        if (drivingVehicle != null)
        {
            UpdateDriving(delta);
        }
        else
        {
            UpdatePlayer(delta);
        }
        UpdateDrones(delta);
        UpdateNpcs(delta);
        UpdateAiVehicles(delta);
        if (toastTime > 0)
        {
            toastTime -= delta;
            if (toastTime <= 0)
            {
                toast = "";
            }
        }
    }

    private void UpdateSun()
    {
        if (sun == null)
        {
            return;
        }
        float daylight = Mathf.Max(0, Mathf.Sin((timeOfDay - 6f) / 12f * Mathf.PI));
        sun.intensity = 0.12f + daylight * 1.1f;
        RenderSettings.ambientIntensity = 0.25f + daylight * 0.35f;
    }

    private void UpdatePlayer(float delta)
    {
        yaw += Input.GetAxisRaw("Mouse X") * 2f;
        pitch = Mathf.Clamp(pitch - Input.GetAxisRaw("Mouse Y") * 2f, -80f, 80f);
        Vector3 forward = V(Mathf.Sin(yaw * Mathf.Deg2Rad), 0, Mathf.Cos(yaw * Mathf.Deg2Rad));
        Vector3 right = V(Mathf.Cos(yaw * Mathf.Deg2Rad), 0, -Mathf.Sin(yaw * Mathf.Deg2Rad));
        float x = (Input.GetKey(KeyCode.D) ? 1f : 0f) - (Input.GetKey(KeyCode.A) || Input.GetKey(KeyCode.Q) ? 1f : 0f);
        float z = (Input.GetKey(KeyCode.W) || Input.GetKey(KeyCode.Z) ? 1f : 0f) - (Input.GetKey(KeyCode.S) ? 1f : 0f);
        Vector3 direction = (forward * z + right * x).normalized;
        float speed = Input.GetKey(KeyCode.LeftShift) ? 6.4f : 3.4f;
        if (playerController.isGrounded && verticalVelocity < 0)
        {
            verticalVelocity = -0.5f;
        }
        else
        {
            verticalVelocity -= 20f * delta;
        }
        if (playerController.isGrounded && Input.GetKey(KeyCode.Space))
        {
            verticalVelocity = 7f;
        }
        playerController.Move((direction * speed + Vector3.up * verticalVelocity) * delta);
        playerCamera.transform.position = playerBody.transform.position + Vector3.up * 1.65f;
        playerCamera.transform.rotation = Quaternion.Euler(pitch, yaw, 0);
    }

    private void UpdateDriving(float delta)
    {
        VehicleState state = FindVehicle(drivingVehicle);
        if (state == null)
        {
            drivingVehicle = null;
            return;
        }
        float throttle = (Input.GetKey(KeyCode.W) || Input.GetKey(KeyCode.Z) ? 1f : 0f) - (Input.GetKey(KeyCode.S) ? 1f : 0f);
        float steer = (Input.GetKey(KeyCode.D) ? 1f : 0f) - (Input.GetKey(KeyCode.A) || Input.GetKey(KeyCode.Q) ? 1f : 0f);
        state.Speed += throttle * 8f * delta;
        if (Mathf.Abs(throttle) < 0.01f)
        {
            state.Speed = Mathf.MoveTowards(state.Speed, 0, 4f * delta);
        }
        state.Speed = Mathf.Clamp(state.Speed, -2f, 25f);
        state.Heading += steer * 1.5f * delta * Mathf.Sign(state.Speed);
        Vector3 forward = V(Mathf.Sin(state.Heading * Mathf.Deg2Rad), 0, Mathf.Cos(state.Heading * Mathf.Deg2Rad));
        drivingVehicle.transform.position += forward * state.Speed * delta;
        drivingVehicle.transform.rotation = Quaternion.Euler(0, state.Heading, 0);
        playerBody.transform.position = drivingVehicle.transform.position;
        Vector3 cameraForward = V(Mathf.Sin(state.Heading * Mathf.Deg2Rad), 0, Mathf.Cos(state.Heading * Mathf.Deg2Rad));
        playerCamera.transform.position = drivingVehicle.transform.position - cameraForward * 7f + Vector3.up * 3.4f;
        playerCamera.transform.LookAt(drivingVehicle.transform.position + cameraForward * 5f + Vector3.up * 1.1f);
    }

    private void UpdateDrones(float delta)
    {
        foreach (DroneState state in drones)
        {
            if (!state.Alive)
            {
                continue;
            }
            state.Phase += delta * 12f;
            state.Object.transform.position = state.Home + V(Mathf.Sin(state.Phase * 0.23f) * 2f, Mathf.Sin(state.Phase * 0.23f) * 0.65f, Mathf.Cos(state.Phase * 0.19f) * 2f);
            Vector3 toPlayer = playerBody.transform.position - state.Object.transform.position;
            if (toPlayer.sqrMagnitude > 0.01f)
            {
                state.Object.transform.rotation = Quaternion.LookRotation(toPlayer);
            }
            state.AttackCooldown -= delta;
            if (toPlayer.magnitude < 24f && state.AttackCooldown <= 0)
            {
                DamagePlayer(4f);
                state.AttackCooldown = Rand(1.8f, 2.8f);
            }
        }
    }

    private void UpdateNpcs(float delta)
    {
        foreach (NpcState state in npcs)
        {
            if (state.Dead || !state.Object.activeSelf)
            {
                continue;
            }
            Vector3 toPlayer = playerBody.transform.position - state.Object.transform.position;
            toPlayer.y = 0;
            if (state.Police && toPlayer.magnitude < 28f)
            {
                if (toPlayer.sqrMagnitude > 0.01f)
                {
                    state.Object.transform.position += toPlayer.normalized * 3.8f * delta;
                    state.Object.transform.rotation = Quaternion.LookRotation(toPlayer);
                }
                continue;
            }
            state.DecisionTimer -= delta;
            if (state.DecisionTimer <= 0)
            {
                state.DecisionTimer = Rand(3, 7);
                state.Wander = V(Rand(-1, 1), 0, Rand(-1, 1)).normalized;
            }
            state.Object.transform.position += state.Wander * 1.15f * delta;
        }
    }

    private void UpdateAiVehicles(float delta)
    {
        foreach (VehicleState state in vehicles)
        {
            if (!state.AI || state.Driver == null || state.Object == drivingVehicle)
            {
                continue;
            }
            state.Speed = Mathf.MoveTowards(state.Speed, 8f, 2f * delta);
            state.Heading += Mathf.Sin(Time.time * 0.4f + state.Object.GetInstanceID()) * 0.15f * delta;
            Vector3 forward = V(Mathf.Sin(state.Heading * Mathf.Deg2Rad), 0, Mathf.Cos(state.Heading * Mathf.Deg2Rad));
            state.Object.transform.position += forward * state.Speed * delta;
            state.Object.transform.rotation = Quaternion.Euler(0, state.Heading, 0);
        }
    }

    private VehicleState FindVehicle(GameObject gameObject)
    {
        foreach (VehicleState state in vehicles)
        {
            if (state.Object == gameObject)
            {
                return state;
            }
        }
        return null;
    }

    private void Shoot()
    {
        if (drivingVehicle != null)
        {
            return;
        }
        if (ammo <= 0)
        {
            ammo = 24;
            return;
        }
        ammo--;
        Ray ray = new Ray(playerCamera.transform.position, playerCamera.transform.forward);
        RaycastHit hit;
        if (Physics.Raycast(ray, out hit, 100f))
        {
            DroneState drone;
            if (droneLookup.TryGetValue(hit.collider.gameObject, out drone) && drone.Alive)
            {
                drone.Health -= 34f;
                if (drone.Health <= 0)
                {
                    drone.Alive = false;
                    drone.Object.SetActive(false);
                    kills++;
                    money += 100;
                    ShowToast("Drone abattu — +100 $ — " + Mathf.Min(kills, 3) + "/3");
                }
            }
            NpcState npc;
            if (npcLookup.TryGetValue(hit.collider.gameObject, out npc) && !npc.Dead)
            {
                npc.Dead = true;
                npc.Object.transform.rotation = Quaternion.Euler(0, 0, 90);
                Collider collider = npc.Object.GetComponent<Collider>();
                if (collider != null)
                {
                    collider.enabled = false;
                }
                money += 25;
                ShowToast("PNJ hors de combat — +25 $");
            }
        }
    }

    private void Interact()
    {
        if (drivingVehicle != null)
        {
            ExitVehicle();
            return;
        }
        VehicleState nearest = null;
        float bestDistance = 3.5f;
        foreach (VehicleState state in vehicles)
        {
            float distance = Vector3.Distance(playerBody.transform.position, state.Object.transform.position);
            if (distance < bestDistance)
            {
                bestDistance = distance;
                nearest = state;
            }
        }
        if (nearest != null)
        {
            EnterVehicle(nearest);
            return;
        }
        foreach (Vector3 point in sleepPoints)
        {
            if (Vector3.Distance(playerBody.transform.position, point) < 3f)
            {
                health = 100f;
                timeOfDay = 6f;
                SaveGame();
                ShowToast("Matin à Port-Soleil — santé restaurée et partie sauvegardée");
                return;
            }
        }
        foreach (Vector3 point in viewPoints)
        {
            if (!viewReward && Vector3.Distance(playerBody.transform.position, point) < 4f)
            {
                viewReward = true;
                money += 50;
                ShowToast("Point de vue découvert — +50 $");
                return;
            }
        }
    }

    private void EnterVehicle(VehicleState state)
    {
        drivingVehicle = state.Object;
        if (state.Driver != null)
        {
            state.Driver.Object.SetActive(true);
            state.Driver = null;
            state.AI = false;
        }
        playerController.enabled = false;
        playerBody.SetActive(false);
        ShowToast("Véhicule pris — ZQSD pour conduire, E pour sortir");
    }

    private void ExitVehicle()
    {
        if (drivingVehicle == null)
        {
            return;
        }
        Vector3 exitPosition = drivingVehicle.transform.position + drivingVehicle.transform.right * 2f;
        drivingVehicle = null;
        playerBody.SetActive(true);
        playerController.enabled = true;
        playerBody.transform.position = exitPosition;
        verticalVelocity = 0;
        ShowToast("Vous sors du véhicule");
    }

    private void DamagePlayer(float amount)
    {
        health = Mathf.Max(0, health - amount);
        if (health <= 0)
        {
            if (drivingVehicle != null)
            {
                ExitVehicle();
            }
            playerBody.transform.position = V(-165, 0.1f, 8);
            health = 100f;
            money = Mathf.Max(0, money - 50);
            yaw = 0;
            pitch = 0;
            ShowToast("Tu te réveilles au hangar — perte de 50 $");
        }
    }

    private void SaveGame()
    {
        PlayerPrefs.SetFloat("PortSoleil.Health", health);
        PlayerPrefs.SetFloat("PortSoleil.X", playerBody.transform.position.x);
        PlayerPrefs.SetFloat("PortSoleil.Z", playerBody.transform.position.z);
        PlayerPrefs.SetInt("PortSoleil.Money", money);
        PlayerPrefs.SetInt("PortSoleil.Ammo", ammo);
        PlayerPrefs.SetInt("PortSoleil.Kills", kills);
        PlayerPrefs.Save();
        ShowToast("Partie sauvegardée");
    }

    private void LoadGame()
    {
        if (!PlayerPrefs.HasKey("PortSoleil.X"))
        {
            return;
        }
        playerBody.transform.position = V(PlayerPrefs.GetFloat("PortSoleil.X"), 0.1f, PlayerPrefs.GetFloat("PortSoleil.Z"));
        health = Mathf.Clamp(PlayerPrefs.GetFloat("PortSoleil.Health", 100), 1, 100);
        money = Mathf.Max(0, PlayerPrefs.GetInt("PortSoleil.Money", 250));
        ammo = Mathf.Clamp(PlayerPrefs.GetInt("PortSoleil.Ammo", 24), 0, 24);
        kills = Mathf.Max(0, PlayerPrefs.GetInt("PortSoleil.Kills", 0));
        ShowToast("Partie chargée");
    }

    private void ShowToast(string text)
    {
        toast = text;
        toastTime = 3f;
    }

    private void OnGUI()
    {
        GUI.Label(new Rect(10, 10, 700, 30), "RIVAGES D'AMBRE — PORT-SOLEIL");
        GUI.Label(new Rect(10, 40, 700, 30), "Drones : " + Mathf.Min(kills, 3) + "/3   Argent : $" + money);
        if (drivingVehicle != null)
        {
            VehicleState state = FindVehicle(drivingVehicle);
            float speed = state == null ? 0 : Mathf.Abs(state.Speed) * 3.6f;
            GUI.Label(new Rect(10, 70, 700, 30), "Vitesse : " + (int)speed + " km/h   E : sortir");
        }
        else
        {
            GUI.Label(new Rect(10, 70, 700, 30), "Santé : " + (int)health + "   Fusil : " + ammo + " / ∞");
            GUI.Label(new Rect(10, Screen.height - 35, 900, 30), "ZQSD : marcher   Souris : regarder   Clic : tirer   E : interagir");
        }
        GUI.Label(new Rect(Screen.width / 2 - 10, Screen.height / 2 - 10, 20, 20), "+");
        if (!string.IsNullOrEmpty(toast) && toastTime > 0)
        {
            GUI.Label(new Rect(Screen.width / 2 - 250, 20, 500, 30), toast);
        }
        if (!playing)
        {
            GUI.Label(new Rect(Screen.width / 2 - 150, Screen.height / 2 - 80, 300, 160), "PAUSE\nÉchap pour reprendre\nF5 : sauvegarder\nF9 : charger");
        }
    }
}
