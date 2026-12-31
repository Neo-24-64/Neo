extends Node3D

const VehicleScript = preload("res://scripts/vehicle.gd")
const CharacterScript = preload("res://scripts/character.gd")
const DroneScript = preload("res://scripts/drone.gd")

var world: Node3D = null
var player: CharacterBody3D = null
var camera: Camera3D = null
var sun: DirectionalLight3D = null
var environment: Environment = null
var gun_root: Node3D = null
var muzzle_flash: OmniLight3D = null
var flashlight: SpotLight3D = null
var hud: CanvasLayer = null
var mission_label: Label = null
var health_label: Label = null
var ammo_label: Label = null
var money_label: Label = null
var interaction_label: Label = null
var toast_label: Label = null
var pause_label: Label = null
var coordinates_label: Label = null
var minimap_image: Image = null
var minimap_texture: ImageTexture = null
var minimap_rect: TextureRect = null

var mat_concrete: StandardMaterial3D = null
var mat_brick: StandardMaterial3D = null
var mat_rust: StandardMaterial3D = null
var mat_road: StandardMaterial3D = null
var mat_ground: StandardMaterial3D = null
var mat_sand: StandardMaterial3D = null
var mat_water: StandardMaterial3D = null
var mat_metal: StandardMaterial3D = null
var mat_dark_metal: StandardMaterial3D = null
var mat_black: StandardMaterial3D = null
var mat_glass: StandardMaterial3D = null
var mat_fabric: StandardMaterial3D = null
var mat_pants: StandardMaterial3D = null
var mat_skin: StandardMaterial3D = null
var mat_leaf: StandardMaterial3D = null
var mat_white: StandardMaterial3D = null
var mat_cyan: StandardMaterial3D = null
var mat_red: StandardMaterial3D = null

var vehicles: Array = []
var characters: Array = []
var drones: Array = []
var boats: Array = []
var buildings: Array = []
var sleep_points: Array = []
var view_points: Array = []
var rng := RandomNumberGenerator.new()

var playing := true
var driving_vehicle = null
var camera_interior := false
var flashlight_on := false
var yaw := 0.0
var pitch := 0.0
var player_health := 100.0
var money := 250
var ammo := 24
var kills := 0
var shot_cooldown := 0.0
var elapsed := 0.0
var time_of_day := 16.0
var toast_time := 0.0
var hud_timer := 0.0
var map_timer := 0.0
var view_reward := false

func _ready() -> void:
	rng.seed = 4848
	_make_materials()
	_build_environment()
	_build_world()
	_build_player()
	_spawn_entities()
	_build_hud()
	_load_game()
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED

func _make_materials() -> void:
	mat_concrete = make_material(Color("8b8b82"), 0.95, 0.0, 0.035)
	mat_brick = make_material(Color("8b4f3c"), 0.9, 0.0, 0.055)
	mat_rust = make_material(Color("8a4d2f"), 0.72, 0.35, 0.045)
	mat_road = make_material(Color("35434a"), 0.96, 0.0, 0.06)
	mat_ground = make_material(Color("64715a"), 1.0, 0.0, 0.025)
	mat_sand = make_material(Color("b79a68"), 0.95, 0.0, 0.08)
	mat_water = make_material(Color("315f68"), 0.2, 0.25)
	mat_water.albedo_color.a = 0.86
	mat_water.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat_metal = make_material(Color("65747a"), 0.35, 0.78, 0.04)
	mat_dark_metal = make_material(Color("202b30"), 0.48, 0.72)
	mat_black = make_material(Color("11191d"), 0.75, 0.0)
	mat_glass = make_material(Color("8db5bd"), 0.12, 0.1)
	mat_glass.albedo_color.a = 0.48
	mat_glass.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat_fabric = make_material(Color("35443f"), 0.95, 0.0, 0.12)
	mat_pants = make_material(Color("303b42"), 0.95, 0.0)
	mat_skin = make_material(Color("b9876d"), 0.88, 0.0)
	mat_leaf = make_material(Color("49634a"), 0.82, 0.0, 0.09)
	mat_white = make_material(Color("d8d6c8"), 0.8, 0.0)
	mat_cyan = make_material(Color("79c9c5"), 0.4, 0.0)
	mat_cyan.emission_enabled = true
	mat_cyan.emission = Color("286d70")
	mat_red = make_material(Color("b94c42"), 0.4, 0.0)
	mat_red.emission_enabled = true
	mat_red.emission = Color("5c1712")

func make_material(color: Color, roughness: float, metallic: float, noise_scale: float = 0.0) -> StandardMaterial3D:
	var material := StandardMaterial3D.new()
	material.albedo_color = color
	material.roughness = roughness
	material.metallic = metallic
	if noise_scale > 0.0:
		var noise := FastNoiseLite.new()
		noise.noise_type = FastNoiseLite.TYPE_SIMPLEX
		noise.frequency = noise_scale
		var texture := NoiseTexture2D.new()
		texture.width = 256
		texture.height = 256
		texture.seamless = true
		texture.noise = noise
		material.albedo_texture = texture
		material.uv1_scale = Vector3(4.0, 4.0, 4.0)
	return material

func _build_environment() -> void:
	var sky_material := ProceduralSkyMaterial.new()
	sky_material.sky_top_color = Color("283e55")
	sky_material.sky_horizon_color = Color("e6a56f")
	sky_material.ground_bottom_color = Color("53666d")
	sky_material.ground_horizon_color = Color("c17e62")
	sky_material.sun_angle_max = 18.0
	var sky := Sky.new()
	sky.sky_material = sky_material
	environment = Environment.new()
	environment.background_mode = Environment.BG_SKY
	environment.sky = sky
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	environment.ambient_light_energy = 0.65
	environment.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	environment.fog_enabled = true
	environment.fog_light_color = Color("8b8580")
	environment.fog_density = 0.002
	var world_environment := WorldEnvironment.new()
	world_environment.environment = environment
	add_child(world_environment)
	sun = DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-35.0, -30.0, 0.0)
	sun.light_color = Color("ffc07a")
	sun.light_energy = 1.25
	sun.shadow_enabled = true
	add_child(sun)

func _build_world() -> void:
	world = Node3D.new()
	world.name = "PortSoleil"
	add_child(world)
	add_box(world, Vector3(560, 0.2, 560), Vector3(0, -0.1, 0), mat_ground, true)
	add_box(world, Vector3(220, 0.05, 620), Vector3(-330, -0.05, 0), mat_water, false)
	add_box(world, Vector3(38, 0.08, 620), Vector3(-211, 0.02, 0), mat_sand, false)
	add_collision_box(Vector3(35, 4, 620), Vector3(-222.5, 2, 0))
	for x in [-80.0, 0.0, 80.0, 160.0]:
		add_box(world, Vector3(18, 0.04, 560), Vector3(x, 0.02, 0), mat_concrete, false)
		add_box(world, Vector3(12, 0.05, 560), Vector3(x, 0.05, 0), mat_road, false)
		for z in range(-260, 261, 18):
			add_box(world, Vector3(0.18, 0.025, 7), Vector3(x, 0.09, z), mat_white, false)
	for z in [-120.0, -40.0, 40.0, 120.0, 200.0]:
		add_box(world, Vector3(560, 0.04, 18), Vector3(0, 0.025, z), mat_concrete, false)
		add_box(world, Vector3(560, 0.05, 12), Vector3(0, 0.055, z), mat_road, false)
		for x in range(-260, 261, 18):
			add_box(world, Vector3(7, 0.025, 0.18), Vector3(x, 0.09, z), mat_white, false)
	_create_building(Vector3(-165, 0, 0), Vector3(38, 12, 28), "HANGAR 07", false, true)
	_create_building(Vector3(-140, 0, 160), Vector3(24, 8, 18), "ENTREPÔT NORD")
	_create_building(Vector3(-40, 0, 160), Vector3(28, 10, 20), "FROID PORTUAIRE")
	_create_building(Vector3(-140, 0, 240), Vector3(22, 7, 16), "ATELIER 12")
	_create_building(Vector3(40, 0, 0), Vector3(20, 22, 18), "TOUR AMBRE")
	_create_building(Vector3(120, 0, 0), Vector3(22, 16, 20), "BUREAUX DU LARGE")
	_create_building(Vector3(40, 0, 80), Vector3(24, 18, 20), "HÔTEL CIRCUIT")
	_create_building(Vector3(120, 0, 80), Vector3(18, 12, 18), "CAFÉ MARÉE")
	_create_building(Vector3(210, 0, 0), Vector3(26, 14, 22), "CENTRE COMMERCIAL")
	_create_building(Vector3(210, 0, 80), Vector3(20, 10, 20), "STATION SOLIEL", true)
	_create_building(Vector3(120, 0, -80), Vector3(24, 12, 18), "GARAGE EST")
	_create_building(Vector3(210, 0, -80), Vector3(22, 9, 18), "MARKET 24")
	_create_building(Vector3(40, 0, 160), Vector3(18, 7, 16), "MAISON D’AMBRE", true)
	_create_building(Vector3(120, 0, 160), Vector3(20, 8, 16), "VILLA ROSEAU", true)
	_create_building(Vector3(40, 0, 240), Vector3(18, 7, 16), "MAISON LUNE", true)
	_create_building(Vector3(-40, 0, 240), Vector3(22, 8, 18), "RÉSIDENCE EST")
	_create_building(Vector3(210, 0, 160), Vector3(24, 12, 18), "HÔTEL PALME")
	_create_building(Vector3(210, 0, 240), Vector3(20, 10, 18), "RESTAURANT BAIE")
	_create_building(Vector3(120, 0, 240), Vector3(22, 9, 18), "HÔTEL DUNE")
	_create_building(Vector3(-140, 0, -200), Vector3(22, 7, 16), "FERME OUEST", true)
	_create_building(Vector3(-40, 0, -220), Vector3(20, 8, 16), "GRANGE CLAIRE")
	_create_building(Vector3(40, 0, -200), Vector3(24, 10, 18), "DOMAINE HAUT", true)
	_create_building(Vector3(120, 0, -200), Vector3(20, 8, 16), "REFUGE COLLINE", true)
	_create_building(Vector3(210, 0, -200), Vector3(18, 7, 16), "CABANE SECRÈTE")
	_create_building(Vector3(210, 0, -160), Vector3(18, 7, 16), "ABRI DU PHARE", true)
	for tree_position in [Vector3(-195, 0, 80), Vector3(-110, 0, 80), Vector3(20, 0, 130), Vector3(140, 0, 130), Vector3(-100, 0, -100), Vector3(20, 0, -100), Vector3(140, 0, -100), Vector3(250, 0, 100)]:
		_add_tree(tree_position)
	for light_position in [Vector3(-72, 0, 48), Vector3(8, 0, 48), Vector3(88, 0, 48), Vector3(168, 0, 48), Vector3(-72, 0, 128)]:
		_add_street_light(light_position)
	for crate_position in [Vector3(-177, 0, -8), Vector3(-171, 0, -5), Vector3(-155, 0, 8), Vector3(-185, 0, 8), Vector3(45, 0, 4)]:
		add_box(world, Vector3(1.4, 1.4, 1.4), crate_position + Vector3(0, 0.7, 0), mat_rust, true)
	for index in range(3):
		_add_boat(Vector3(-275 - index * 25, 0, -100 + index * 105), index)
	view_points.append(Vector3(220, 0, -220))
	add_box(world, Vector3(12, 0.4, 12), Vector3(220, 0.2, -220), mat_concrete, true)
	_add_label_3d("POINT DE VUE", Vector3(220, 3.2, -224))

func _create_building(center: Vector3, size: Vector3, title: String, house: bool = false, hangar: bool = false) -> void:
	var width := size.x
	var height := size.y
	var depth := size.z
	var wall_material := mat_brick if int(abs(center.x + center.z)) % 2 == 0 else mat_concrete
	if hangar:
		wall_material = mat_concrete
	add_box(world, Vector3(width, 0.18, depth), center + Vector3(0, 0.09, 0), mat_concrete, false)
	add_box(world, Vector3(width, height, 0.4), center + Vector3(0, height / 2, -depth / 2), wall_material, true)
	add_box(world, Vector3(0.4, height, depth), center + Vector3(-width / 2, height / 2, 0), wall_material, true)
	add_box(world, Vector3(0.4, height, depth), center + Vector3(width / 2, height / 2, 0), wall_material, true)
	var side_width := (width - 2.6) / 2
	add_box(world, Vector3(side_width, height, 0.4), center + Vector3(-width / 2 + side_width / 2, height / 2, depth / 2), wall_material, true)
	add_box(world, Vector3(side_width, height, 0.4), center + Vector3(width / 2 - side_width / 2, height / 2, depth / 2), wall_material, true)
	add_box(world, Vector3(width + 0.5, 0.28, depth + 0.5), center + Vector3(0, height + 0.14, 0), mat_dark_metal, false)
	_add_label_3d(title, center + Vector3(0, 3.65, depth / 2 + 0.3))
	buildings.append({"position": center, "size": size})
	if house:
		sleep_points.append(center + Vector3(-width * 0.22, 0, -depth * 0.15))
		add_box(world, Vector3(2.3, 0.45, 4.2), center + Vector3(-width * 0.22, 0.42, -depth * 0.15), mat_fabric, false)
		add_box(world, Vector3(1.8, 0.18, 1.1), center + Vector3(-width * 0.22, 0.75, -depth * 0.15 - 1.25), mat_white, false)
	elif not hangar:
		add_box(world, Vector3(1.25, 1.25, 1.25), center + Vector3(width * 0.22, 0.625, -depth * 0.2), mat_rust, true)

func _add_label_3d(text: String, label_position: Vector3) -> void:
	var label := Label3D.new()
	label.text = text
	label.position = label_position
	label.font_size = 48
	label.pixel_size = 0.006
	label.modulate = Color("e9c28b")
	world.add_child(label)

func _add_tree(tree_position: Vector3) -> void:
	add_cylinder(world, 0.25, 0.35, 3.8, tree_position + Vector3(0, 1.9, 0), mat_rust)
	for index in range(3):
		_add_sphere(world, 1.5 - index * 0.2, tree_position + Vector3((index - 1) * 0.55, 4.1 + index * 0.65, (index % 2) * 0.4), mat_leaf)
	add_collision_box(Vector3(0.65, 3.0, 0.65), tree_position + Vector3(0, 1.5, 0))

func _add_street_light(light_position: Vector3) -> void:
	add_cylinder(world, 0.09, 0.13, 6.5, light_position + Vector3(0, 3.25, 0), mat_dark_metal)
	add_box(world, Vector3(1.8, 0.12, 0.12), light_position + Vector3(0.8, 6.35, 0), mat_dark_metal, false)
	var bulb_material := make_material(Color("ffc47d"), 0.4, 0.0)
	bulb_material.emission_enabled = true
	bulb_material.emission = Color("ffb45e")
	bulb_material.emission_energy_multiplier = 2.0
	add_box(world, Vector3(0.65, 0.16, 0.35), light_position + Vector3(1.55, 6.2, 0), bulb_material, false)
	var light := OmniLight3D.new()
	light.position = light_position + Vector3(1.55, 5.8, 0)
	light.light_color = Color("ffc47d")
	light.light_energy = 1.2
	light.omni_range = 18.0
	world.add_child(light)

func _add_boat(boat_position: Vector3, index: int) -> void:
	var boat := Node3D.new()
	boat.position = boat_position
	world.add_child(boat)
	add_box(boat, Vector3(3.2, 0.7, 7), Vector3(0, 0.35, 0), mat_rust, false)
	add_box(boat, Vector3(2.1, 1.3, 2.4), Vector3(0, 1.25, -0.5), mat_white, false)
	add_box(boat, Vector3(1.7, 0.65, 0.08), Vector3(0, 1.5, 0.75), mat_glass, false)
	add_cylinder(boat, 0.06, 0.06, 4.5, Vector3(0, 3.4, -0.5), mat_dark_metal)
	boats.append({"node": boat, "base": boat_position, "phase": index * 2.1})

func add_box(parent: Node3D, size: Vector3, box_position: Vector3, material: Material, solid: bool = true) -> MeshInstance3D:
	var instance := MeshInstance3D.new()
	var mesh := BoxMesh.new()
	mesh.size = size
	instance.mesh = mesh
	instance.material_override = material
	instance.position = box_position
	parent.add_child(instance)
	if solid:
		add_collision_box(size, box_position, parent)
	return instance

func add_collision_box(size: Vector3, box_position: Vector3, parent: Node3D = null) -> void:
	var body := StaticBody3D.new()
	body.position = box_position
	if parent == null:
		world.add_child(body)
	else:
		parent.add_child(body)
	var shape := BoxShape3D.new()
	shape.size = size
	var collision := CollisionShape3D.new()
	collision.shape = shape
	body.add_child(collision)

func add_cylinder(parent: Node3D, top_radius: float, bottom_radius: float, height: float, cylinder_position: Vector3, material: Material) -> MeshInstance3D:
	var instance := MeshInstance3D.new()
	var mesh := CylinderMesh.new()
	mesh.top_radius = top_radius
	mesh.bottom_radius = bottom_radius
	mesh.height = height
	mesh.radial_segments = 12
	instance.mesh = mesh
	instance.material_override = material
	instance.position = cylinder_position
	parent.add_child(instance)
	return instance

func _add_sphere(parent: Node3D, radius: float, sphere_position: Vector3, material: Material) -> void:
	var instance := MeshInstance3D.new()
	var mesh := SphereMesh.new()
	mesh.radius = radius
	mesh.height = radius * 2.0
	instance.mesh = mesh
	instance.material_override = material
	instance.position = sphere_position
	parent.add_child(instance)

func _build_player() -> void:
	player = CharacterBody3D.new()
	player.name = "Joueur"
	player.position = Vector3(-165, 0.1, 8)
	add_child(player)
	var capsule := CapsuleShape3D.new()
	capsule.radius = 0.35
	capsule.height = 1.8
	var collision := CollisionShape3D.new()
	collision.shape = capsule
	collision.position.y = 0.9
	player.add_child(collision)
	var visual := Node3D.new()
	visual.visible = false
	player.add_child(visual)
	add_box(visual, Vector3(0.68, 0.72, 0.36), Vector3(0, 1.18, 0), mat_fabric, false)
	_add_sphere(visual, 0.27, Vector3(0, 1.76, 0), mat_skin)
	camera = Camera3D.new()
	camera.current = true
	camera.fov = 72.0
	camera.near = 0.05
	camera.far = 700.0
	camera.rotation_order = EULER_ORDER_YXZ
	add_child(camera)
	gun_root = Node3D.new()
	gun_root.position = Vector3(0.42, -0.34, -0.62)
	camera.add_child(gun_root)
	add_box(gun_root, Vector3(0.2, 0.2, 0.72), Vector3(0, 0, -0.28), mat_metal, false)
	add_box(gun_root, Vector3(0.16, 0.12, 0.42), Vector3(0, -0.13, -0.12), mat_dark_metal, false)
	add_cylinder(gun_root, 0.035, 0.035, 0.78, Vector3(0, 0.025, -0.91), mat_metal).rotation.x = PI / 2
	add_box(gun_root, Vector3(0.12, 0.28, 0.18), Vector3(0, -0.25, 0.02), mat_fabric, false)
	_add_sphere(gun_root, 0.13, Vector3(-0.16, -0.18, -0.48), mat_fabric)
	_add_sphere(gun_root, 0.14, Vector3(0.12, -0.23, 0.02), mat_fabric)
	muzzle_flash = OmniLight3D.new()
	muzzle_flash.position = Vector3(0.42, -0.2, -1.8)
	muzzle_flash.light_color = Color("ffc06a")
	muzzle_flash.light_energy = 0.0
	muzzle_flash.omni_range = 7.0
	camera.add_child(muzzle_flash)
	flashlight = SpotLight3D.new()
	flashlight.position = Vector3(0.18, -0.08, 0)
	flashlight.spot_range = 38.0
	flashlight.spot_angle = 35.0
	flashlight.light_color = Color("d5e8e2")
	flashlight.light_energy = 0.0
	camera.add_child(flashlight)

func _spawn_entities() -> void:
	for drone_position in [Vector3(-165, 4.5, -5), Vector3(-154, 5.2, 4), Vector3(-176, 4.1, 7)]:
		_spawn_drone(drone_position)
	_spawn_vehicle("citadine", Vector3(-145, 0.55, 9), PI / 2, false)
	_spawn_vehicle("sport", Vector3(-151, 0.55, -8), -PI / 2, false)
	_spawn_vehicle("4x4", Vector3(-178, 0.55, 19), PI, false)
	_spawn_vehicle("moto", Vector3(-157, 0.55, 18), 0.0, false)
	_spawn_vehicle("berline", Vector3(0, 0.55, 40), 0.0, true, true)
	_spawn_vehicle("utilitaire", Vector3(80, 0.55, -40), PI / 2, true, true)
	_spawn_vehicle("service", Vector3(-80, 0.55, 120), PI, true, true)
	_spawn_vehicle("citadine", Vector3(160, 0.55, 40), -PI / 2, true, true)
	_spawn_vehicle("sport", Vector3(80, 0.55, 200), PI / 2, true, true)
	_spawn_vehicle("police", Vector3(0, 0.55, -40), 0.0, true, true, "police")
	_spawn_vehicle("police", Vector3(160, 0.55, 120), PI, true, true, "police")
	_spawn_vehicle("berline", Vector3(80, 0.55, 40), PI / 2, false)
	_spawn_vehicle("utilitaire", Vector3(-80, 0.55, -120), 0.0, false)
	_spawn_vehicle("4x4", Vector3(160, 0.55, -120), PI / 2, false)
	for pedestrian_position in [Vector3(-75, 0.1, 30), Vector3(-5, 0.1, 50), Vector3(75, 0.1, 30), Vector3(155, 0.1, 50), Vector3(-75, 0.1, 110), Vector3(5, 0.1, 130), Vector3(85, 0.1, 110), Vector3(155, 0.1, 130), Vector3(-75, 0.1, -30), Vector3(5, 0.1, -50), Vector3(85, 0.1, -30), Vector3(155, 0.1, -50), Vector3(20, 0.1, 170), Vector3(75, 0.1, 190), Vector3(-90, 0.1, -190), Vector3(50, 0.1, -190)]:
		_spawn_character(pedestrian_position, "civil", "Habitant de Port-Soleil")

func _spawn_drone(drone_position: Vector3) -> void:
	var drone = DroneScript.new()
	add_child(drone)
	drone.setup(self, drone_position)
	drones.append(drone)

func _spawn_character(character_position: Vector3, role: String, character_name: String):
	var character = CharacterScript.new()
	add_child(character)
	character.setup(self, character_position, role, character_name)
	characters.append(character)
	return character

func _spawn_vehicle(kind: String, vehicle_position: Vector3, heading: float, ai: bool, with_driver: bool = false, role: String = "civil"):
	var vehicle = VehicleScript.new()
	add_child(vehicle)
	vehicle.setup(self, kind, vehicle_position, heading, ai)
	vehicles.append(vehicle)
	if with_driver:
		var driver = _spawn_character(vehicle_position, role, "Police · Escouade Côtière" if role == "police" else "Conducteur de Port-Soleil")
		driver.home_vehicle = vehicle
		vehicle.enter_character(driver)
	return vehicle

func _build_hud() -> void:
	hud = CanvasLayer.new()
	add_child(hud)
	mission_label = _make_label("MISSION PRINCIPALE\nAbats les drones du hangar\n0 / 3 drones", Vector2(25, 85), 18, Color("f2b66d"))
	health_label = _make_label("Santé : 100", Vector2(25, 660), 18, Color("8ed6d0"))
	ammo_label = _make_label("Fusil : 24 / ∞", Vector2(535, 660), 22, Color("f1e9d5"))
	money_label = _make_label("Argent : $ 250", Vector2(1050, 660), 18, Color("f2b66d"))
	coordinates_label = _make_label("HANGAR DE LA CÔTE", Vector2(25, 45), 14, Color("8ed6d0"))
	interaction_label = _make_label("", Vector2(430, 575), 16, Color("f1e9d5"))
	toast_label = _make_label("Bienvenue à Port-Soleil", Vector2(400, 25), 16, Color("f1e9d5"))
	pause_label = _make_label("PAUSE\nÉchap pour reprendre\nF5 : sauvegarder", Vector2(500, 280), 26, Color("f2b66d"))
	pause_label.visible = false
	var crosshair := _make_label("+", Vector2(625, 340), 30, Color("f1e9d5"))
	crosshair.name = "Crosshair"
	minimap_image = Image.create(180, 180, false, Image.FORMAT_RGBA8)
	minimap_image.fill(Color("142a30"))
	minimap_texture = ImageTexture.create_from_image(minimap_image)
	minimap_rect = TextureRect.new()
	minimap_rect.texture = minimap_texture
	minimap_rect.position = Vector2(1060, 85)
	minimap_rect.size = Vector2(180, 180)
	hud.add_child(minimap_rect)
	_update_hud()
	_update_minimap()
	toast_time = 3.0

func _make_label(text: String, label_position: Vector2, font_size: int, color: Color) -> Label:
	var label := Label.new()
	label.text = text
	label.position = label_position
	label.add_theme_font_size_override("font_size", font_size)
	label.add_theme_color_override("font_color", color)
	label.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.8))
	label.add_theme_constant_override("shadow_offset_x", 2)
	label.add_theme_constant_override("shadow_offset_y", 2)
	hud.add_child(label)
	return label

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED and driving_vehicle == null:
		yaw -= event.relative.x * 0.002
		pitch = clampf(pitch - event.relative.y * 0.002, -1.35, 1.35)
	if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		shoot()
	if event is InputEventKey and event.pressed and not event.echo:
		match event.keycode:
			KEY_ESCAPE:
				_toggle_pause()
			KEY_E:
				interact()
			KEY_R:
				if driving_vehicle == null:
					ammo = 24
					_show_toast("Chargeur rechargé")
			KEY_F:
				if driving_vehicle == null:
					flashlight_on = not flashlight_on
					flashlight.light_energy = 2.0 if flashlight_on else 0.0
			KEY_V:
				if driving_vehicle != null:
					camera_interior = not camera_interior
			KEY_F5:
				save_game()
			KEY_F9:
				_load_game()

func _toggle_pause() -> void:
	playing = not playing
	pause_label.visible = not playing
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED if playing else Input.MOUSE_MODE_VISIBLE

func _physics_process(delta: float) -> void:
	if not playing:
		return
	elapsed += delta
	time_of_day = fmod(time_of_day + delta * 0.008, 24.0)
	shot_cooldown = maxf(0.0, shot_cooldown - delta)
	muzzle_flash.light_energy = maxf(0.0, muzzle_flash.light_energy - delta * 180.0)
	if driving_vehicle != null:
		_update_driving()
	else:
		_update_player(delta)
	_update_police(delta)
	_update_hud()

func _process(delta: float) -> void:
	if not playing:
		return
	var daylight := maxf(0.0, sin((time_of_day - 6.0) / 12.0 * PI))
	sun.light_energy = 0.12 + daylight * 1.25
	environment.ambient_light_energy = 0.25 + daylight * 0.4
	for boat in boats:
		boat.node.position.y = sin(elapsed * 0.8 + boat.phase) * 0.18
		boat.node.rotation.z = sin(elapsed * 0.55 + boat.phase) * 0.035
		boat.node.position.x = boat.base.x + sin(elapsed * 0.08 + boat.phase) * 12.0
		boat.node.position.z = boat.base.z + cos(elapsed * 0.06 + boat.phase) * 18.0
	if toast_time > 0.0:
		toast_time -= delta
		if toast_time <= 0.0:
			toast_label.visible = false
	hud_timer -= delta
	map_timer -= delta
	if hud_timer <= 0.0:
		hud_timer = 0.1
		_update_hud()
	if map_timer <= 0.0:
		map_timer = 0.5
		_update_minimap()

func _update_player(delta: float) -> void:
	var direction := Vector3.ZERO
	if Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_Z):
		direction.z -= 1.0
	if Input.is_key_pressed(KEY_S):
		direction.z += 1.0
	if Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_Q):
		direction.x -= 1.0
	if Input.is_key_pressed(KEY_D):
		direction.x += 1.0
	direction = direction.normalized().rotated(Vector3.UP, yaw)
	var speed := 6.4 if Input.is_key_pressed(KEY_SHIFT) else 3.4
	player.velocity.x = direction.x * speed
	player.velocity.z = direction.z * speed
	if not player.is_on_floor():
		player.velocity.y -= 20.0 * delta
	else:
		player.velocity.y = -0.5
		if Input.is_key_pressed(KEY_SPACE):
			player.velocity.y = 7.0
	player.move_and_slide()
	camera.position = player.position + Vector3(0, 1.65, 0)
	camera.rotation = Vector3(pitch, yaw, 0)
	gun_root.visible = true

func _update_driving() -> void:
	if driving_vehicle == null:
		return
	var vehicle = driving_vehicle
	player.position = vehicle.position
	var forward := Vector3(sin(vehicle.heading), 0, cos(vehicle.heading))
	gun_root.visible = false
	if camera_interior:
		camera.position = vehicle.position + Vector3(0, 1.45, 0) + forward * 0.25
		camera.look_at(vehicle.position + forward * 12.0 + Vector3(0, 1.2, 0))
	else:
		camera.position = vehicle.position - forward * 7.0 + Vector3(0, 3.4, 0)
		camera.look_at(vehicle.position + forward * 5.0 + Vector3(0, 1.1, 0))

func _update_police(_delta: float) -> void:
	for character in characters:
		if character.role != "police" or not character.alive:
			continue
		var character_position: Vector3 = character.vehicle.position if character.vehicle != null else character.position
		var distance := character_position.distance_to(player.position)
		if character.vehicle != null and distance < 19.0 and character.attack_cooldown <= 0.0:
			var police_vehicle = character.vehicle
			police_vehicle.exit_character(character)
			character.state = "chase"
			character.home_vehicle = police_vehicle
			character.attack_cooldown = 18.0
			_show_toast("Un policier sort de son véhicule")
		elif character.vehicle == null and character.state == "chase" and (distance > 34.0 or character.attack_cooldown <= 0.0):
			character.state = "returning"

func shoot() -> void:
	if not playing or driving_vehicle != null or shot_cooldown > 0.0:
		return
	if ammo <= 0:
		_show_toast("Chargeur vide — appuie sur R")
		return
	ammo -= 1
	shot_cooldown = 0.13
	muzzle_flash.light_energy = 4.0
	var from := camera.global_position
	var to := from - camera.global_transform.basis.z * 100.0
	var query := PhysicsRayQueryParameters3D.create(from, to)
	query.exclude = [player.get_rid()]
	var result := get_world_3d().direct_space_state.intersect_ray(query)
	if not result.is_empty():
		var collider = result.collider
		if collider.has_method("take_damage"):
			collider.take_damage(34.0, from)
		spark_burst(result.position, Color("ffc06a"))
	var muzzle_position := gun_root.to_global(Vector3(0, 0.025, -1.46))
	spark_burst(muzzle_position, Color("ffd18a"), 3)

func interact() -> void:
	if not playing:
		return
	if driving_vehicle != null:
		driving_vehicle.exit_character(player)
		gun_root.visible = true
		_show_toast("Vous sors du véhicule")
		return
	var nearest = null
	var nearest_distance := 3.5
	for vehicle in vehicles:
		var distance := player.position.distance_to(vehicle.position)
		if distance < nearest_distance:
			nearest = vehicle
			nearest_distance = distance
	if nearest != null:
		nearest.enter_character(player)
		_show_toast("Véhicule pris — ZQSD pour conduire, E pour sortir")
		return
	for sleep_position in sleep_points:
		if player.position.distance_to(sleep_position) < 3.0:
			player_health = 100.0
			time_of_day = 6.0
			save_game()
			_show_toast("Matin à Port-Soleil — santé restaurée et partie sauvegardée")
			return
	for view_position in view_points:
		if player.position.distance_to(view_position) < 4.0 and not view_reward:
			view_reward = true
			money += 50
			_show_toast("Point de vue découvert — +50 $")
			return

func damage_player(amount: float) -> void:
	if not playing:
		return
	player_health = maxf(0.0, player_health - amount)
	if player_health <= 0.0:
		if driving_vehicle != null:
			driving_vehicle.exit_character(player)
		player.position = Vector3(-165, 0.1, 8)
		player_health = 100.0
		money = max(0, money - 50)
		yaw = 0.0
		pitch = 0.0
		_show_toast("Tu te réveilles au hangar — perte de 50 $")

func on_drone_destroyed(drone) -> void:
	kills += 1
	money += 100
	spark_burst(drone.position, Color("ff8b45"), 18)
	_show_toast("Drone abattu — +100 $ — %d/3" % mini(kills, 3))

func on_character_destroyed(character) -> void:
	money += 25
	spark_burst(character.position, Color("d5a34e"), 8)
	_show_toast("%s est hors de combat — +25 $" % character.display_name)

func spark_burst(burst_position: Vector3, color: Color, count: int = 8) -> void:
	if world == null:
		return
	for index in range(count):
		var spark := MeshInstance3D.new()
		var mesh := BoxMesh.new()
		mesh.size = Vector3(0.04, 0.04, 0.18)
		spark.mesh = mesh
		var material := StandardMaterial3D.new()
		material.albedo_color = color
		material.emission_enabled = true
		material.emission = color
		spark.material_override = material
		spark.position = burst_position
		world.add_child(spark)
		var direction := Vector3(rng.randf_range(-1, 1), rng.randf_range(0.2, 1.4), rng.randf_range(-1, 1)).normalized()
		var tween := create_tween()
		tween.tween_property(spark, "position", burst_position + direction * rng.randf_range(1.0, 3.0) + Vector3(0, -1.0, 0), 0.45)
		tween.parallel().tween_property(spark, "scale", Vector3.ZERO, 0.45)
		tween.tween_callback(spark.queue_free)

func _show_toast(text: String) -> void:
	if toast_label == null:
		return
	toast_label.text = text
	toast_label.visible = true
	toast_time = 3.0

func _update_hud() -> void:
	if mission_label == null:
		return
	mission_label.text = "MISSION PRINCIPALE\nAbats les drones du hangar\n%d / 3 drones" % mini(kills, 3) if kills < 3 else "MISSION TERMINÉE\nExplore Port-Soleil\n%d drones neutralisés" % kills
	health_label.text = "Santé : %d" % int(player_health)
	money_label.text = "Argent : $ %d" % money
	if driving_vehicle != null:
		ammo_label.text = "Vitesse : %d km/h" % int(abs(driving_vehicle.speed) * 3.6)
	else:
		ammo_label.text = "Fusil : %d / ∞" % ammo
	coordinates_label.text = "X %d · Z %d" % [int(player.position.x), int(player.position.z)]
	var prompt := ""
	if driving_vehicle != null:
		prompt = "E : sortir du véhicule  ·  V : caméra"
	else:
		var nearest_distance := 3.5
		for vehicle in vehicles:
			if player.position.distance_to(vehicle.position) < nearest_distance:
				prompt = "E : prendre ou voler ce véhicule"
				nearest_distance = player.position.distance_to(vehicle.position)
		for sleep_position in sleep_points:
			if player.position.distance_to(sleep_position) < 3.0:
				prompt = "E : dormir jusqu’au matin"
	interaction_label.text = prompt

func _update_minimap() -> void:
	if minimap_image == null:
		return
	minimap_image.fill(Color("142a30"))
	_map_rect(Rect2(0, 0, 22, 180), Color("1c4652"))
	for x in [-80.0, 0.0, 80.0, 160.0]:
		_map_rect(Rect2(_map_x(x) - 2, 0, 4, 180), Color("40575a"))
	for z in [-120.0, -40.0, 40.0, 120.0, 200.0]:
		_map_rect(Rect2(0, _map_y(z) - 2, 180, 4), Color("40575a"))
	for building in buildings:
		var center: Vector3 = building.position
		var size: Vector3 = building.size
		_map_rect(Rect2(_map_x(center.x - size.x / 2), _map_y(center.z - size.z / 2), maxf(2, size.x / 560.0 * 180.0), maxf(2, size.z / 560.0 * 180.0)), Color("809087"))
	for drone in drones:
		if drone.alive:
			_map_pixel(Vector2(_map_x(drone.position.x), _map_y(drone.position.z)), Color("f2b66d"))
	_map_pixel(Vector2(_map_x(player.position.x), _map_y(player.position.z)), Color("b8f1e7"))
	minimap_texture.update(minimap_image)

func _map_x(x: float) -> float:
	return (x + 280.0) / 560.0 * 180.0

func _map_y(z: float) -> float:
	return (z + 280.0) / 560.0 * 180.0

func _map_rect(rect: Rect2, color: Color) -> void:
	for y in range(maxi(0, int(rect.position.y)), mini(180, int(rect.end.y))):
		for x in range(maxi(0, int(rect.position.x)), mini(180, int(rect.end.x))):
			minimap_image.set_pixel(x, y, color)

func _map_pixel(map_position: Vector2, color: Color) -> void:
	var x := clampi(int(map_position.x), 0, 179)
	var y := clampi(int(map_position.y), 0, 179)
	minimap_image.set_pixel(x, y, color)

func save_game() -> void:
	var data := {"x": player.position.x, "z": player.position.z, "health": player_health, "money": money, "ammo": ammo, "kills": kills}
	var file := FileAccess.open("user://port_soleil_save.json", FileAccess.WRITE)
	if file != null:
		file.store_string(JSON.stringify(data))
		_show_toast("Partie sauvegardée")

func _load_game() -> void:
	if not FileAccess.file_exists("user://port_soleil_save.json"):
		return
	var file := FileAccess.open("user://port_soleil_save.json", FileAccess.READ)
	if file == null:
		return
	var data = JSON.parse_string(file.get_as_text())
	if data is Dictionary:
		player.position = Vector3(float(data.get("x", -165)), 0.1, float(data.get("z", 8)))
		player_health = clampf(float(data.get("health", 100)), 1.0, 100.0)
		money = maxi(0, int(data.get("money", 250)))
		ammo = clampi(int(data.get("ammo", 24)), 0, 24)
		kills = maxi(0, int(data.get("kills", 0)))
