extends CharacterBody3D

var main = null
var kind := "citadine"
var ai := true
var driver = null
var speed := 0.0
var heading := 0.0
var max_speed := 25.0
var acceleration := 8.0
var handling := 1.5
var route_target := Vector3.ZERO
var rng := RandomNumberGenerator.new()
var headlight: SpotLight3D = null
var police_lights: Array = []

func setup(p_main, p_kind: String, p_position: Vector3, p_heading: float, p_ai: bool) -> void:
	main = p_main
	kind = p_kind
	position = p_position
	heading = p_heading
	ai = p_ai
	rng.seed = int(abs(position.x * 31.0 + position.z * 17.0)) + 700
	match kind:
		"sport":
			max_speed = 43.0
			acceleration = 15.0
			handling = 1.8
		"moto":
			max_speed = 37.0
			acceleration = 17.0
			handling = 2.1
		"4x4":
			max_speed = 29.0
			acceleration = 11.0
			handling = 1.25
		"utilitaire":
			max_speed = 21.0
			acceleration = 6.0
			handling = 1.1
		"service":
			max_speed = 19.0
			acceleration = 5.0
			handling = 1.05
		"police":
			max_speed = 35.0
			acceleration = 12.0
			handling = 1.5
		_:
			max_speed = 25.0
			acceleration = 8.0
			handling = 1.65
	_build()
	choose_route()

func _build() -> void:
	var width := 1.8
	var length := 4.2
	if kind == "moto":
		width = 0.75
		length = 2.2
	elif kind == "utilitaire":
		width = 2.15
		length = 5.3
	elif kind == "4x4":
		width = 2.1
		length = 4.7
	var paint: StandardMaterial3D = main.make_material(Color("b7664f") if kind == "citadine" else Color("49677a"), 0.35, 0.45)
	if kind == "sport":
		paint.albedo_color = Color("d19b45")
	elif kind == "police":
		paint.albedo_color = Color("263e59")
	elif kind == "4x4":
		paint.albedo_color = Color("596b4c")
	var body: MeshInstance3D = main.add_box(self, Vector3(width, 0.65, length), Vector3.ZERO, paint, false)
	body.name = "Carrosserie"
	if kind != "moto":
		main.add_box(self, Vector3(width * 0.82, 0.62, length * 0.46), Vector3(0, 0.55, -0.15), paint, false)
		main.add_box(self, Vector3(width * 0.86, 0.42, length * 0.31), Vector3(0, 0.68, 0.55), main.mat_glass, false)
	var shape := BoxShape3D.new()
	shape.size = Vector3(width, 1.2, length)
	var collision := CollisionShape3D.new()
	collision.shape = shape
	add_child(collision)
	var wheel_mesh := CylinderMesh.new()
	wheel_mesh.top_radius = 0.36 if kind == "moto" else 0.43
	wheel_mesh.bottom_radius = wheel_mesh.top_radius
	wheel_mesh.height = 0.24
	wheel_mesh.radial_segments = 12
	var wheel_positions: Array = []
	if kind == "moto":
		wheel_positions = [Vector3(0, -0.12, length * 0.32), Vector3(0, -0.12, -length * 0.32)]
	else:
		wheel_positions = [Vector3(-width / 2, -0.12, length * 0.32), Vector3(width / 2, -0.12, length * 0.32), Vector3(-width / 2, -0.12, -length * 0.32), Vector3(width / 2, -0.12, -length * 0.32)]
	for wheel_position in wheel_positions:
		var wheel := MeshInstance3D.new()
		wheel.mesh = wheel_mesh
		wheel.material_override = main.mat_black
		wheel.position = wheel_position
		wheel.rotation.z = PI / 2
		add_child(wheel)
	var light_material: StandardMaterial3D = main.make_material(Color("ffe0a3"), 0.25, 0.0)
	light_material.emission_enabled = true
	light_material.emission = Color("ffb45e")
	light_material.emission_energy_multiplier = 1.5
	for x in [-width * 0.32, width * 0.32]:
		main.add_box(self, Vector3(0.28, 0.2, 0.08), Vector3(x, 0.05, length / 2 + 0.05), light_material, false)
	headlight = SpotLight3D.new()
	headlight.position = Vector3(0, 0.25, length / 2)
	headlight.rotation.y = PI
	headlight.spot_range = 32.0
	headlight.spot_angle = 35.0
	headlight.light_color = Color("ffd29a")
	headlight.light_energy = 0.0
	add_child(headlight)
	if kind == "police":
		var cyan: StandardMaterial3D = main.make_material(Color("79c9c5"), 0.3, 0.0)
		cyan.emission_enabled = true
		cyan.emission = Color("286d70")
		cyan.emission_energy_multiplier = 2.0
		var red: StandardMaterial3D = main.make_material(Color("b94c42"), 0.3, 0.0)
		red.emission_enabled = true
		red.emission = Color("5c1712")
		red.emission_energy_multiplier = 2.0
		police_lights = [main.add_box(self, Vector3(width * 0.65, 0.16, 0.45), Vector3(0, 1.0, -0.15), cyan, false), main.add_box(self, Vector3(width * 0.65, 0.16, 0.45), Vector3(0, 1.17, -0.15), red, false)]

func _physics_process(delta: float) -> void:
	if main == null or not main.playing:
		return
	var throttle := 0.0
	var brake := 0.0
	var steer := 0.0
	if driver == main.player and main.driving_vehicle == self:
		throttle = 1.0 if Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_Z) else 0.0
		brake = 1.0 if Input.is_key_pressed(KEY_S) else 0.0
		steer = 1.0 if Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_Q) else 0.0
		if Input.is_key_pressed(KEY_D):
			steer -= 1.0
	elif driver != null and ai:
		if position.distance_to(route_target) < 7.0:
			choose_route()
		var direction := route_target - position
		direction.y = 0.0
		var desired := atan2(direction.x, direction.z)
		steer = clamp(wrapf(desired - heading, -PI, PI) * 1.8, -1.0, 1.0)
		throttle = 0.65 if abs(wrapf(desired - heading, -PI, PI)) < 1.2 else 0.25
		if position.distance_to(main.player.position) < 5.0:
			brake = 1.0
	else:
		speed = move_toward(speed, 0.0, 12.0 * delta)
	if throttle > 0.0:
		speed += acceleration * throttle * delta
	if brake > 0.0:
		if speed > 0.1:
			speed = max(0.0, speed - 18.0 * brake * delta)
		elif driver == main.player:
			speed = max(-7.0, speed - 8.0 * brake * delta)
		else:
			speed = move_toward(speed, 0.0, 12.0 * delta)
	if throttle == 0.0 and brake == 0.0:
		speed = move_toward(speed, 0.0, 2.0 * delta)
	speed = clamp(speed, -7.0, max_speed)
	if abs(speed) > 0.2:
		heading += steer * handling * delta * signf(speed) * minf(1.0, abs(speed) / 5.0)
	velocity = Vector3(sin(heading), 0.0, cos(heading)) * speed
	move_and_slide()
	rotation.y = heading
	if headlight != null:
		headlight.light_energy = 1.4 if driver != null else 0.0
	if not police_lights.is_empty():
		var flash := sin(main.elapsed * 12.0) > 0.0
		police_lights[0].material_override.emission_energy_multiplier = 2.5 if flash else 0.25
		police_lights[1].material_override.emission_energy_multiplier = 0.25 if flash else 2.5

func choose_route() -> void:
	var roads := [-80.0, 0.0, 80.0, 160.0]
	var cross_roads := [-120.0, -40.0, 40.0, 120.0, 200.0]
	route_target = Vector3(roads[rng.randi_range(0, roads.size() - 1)], 0.55, cross_roads[rng.randi_range(0, cross_roads.size() - 1)])
	if position.distance_to(route_target) < 8.0:
		choose_route()

func enter_character(character) -> void:
	if driver != null and driver != character:
		exit_character(driver)
	driver = character
	if character == main.player:
		main.driving_vehicle = self
		main.player.visible = false
		main.player.velocity = Vector3.ZERO
		main.player.collision_layer = 0
		main.player.collision_mask = 0
	else:
		character.enter_vehicle(self)
	if headlight != null:
		headlight.light_energy = 1.4

func exit_character(character = null) -> void:
	if character == null:
		character = driver
	if character == null:
		return
	var side := Vector3(cos(heading), 0.0, -sin(heading))
	var exit_position := position + side * 2.0
	exit_position.y = 0.1
	if character == main.player:
		main.driving_vehicle = null
		main.player.visible = true
		main.player.position = exit_position
		main.player.velocity = Vector3.ZERO
		main.player.collision_layer = 1
		main.player.collision_mask = 1
	else:
		character.exit_vehicle(exit_position)
	driver = null
	if headlight != null:
		headlight.light_energy = 0.0
