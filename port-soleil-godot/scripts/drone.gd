extends StaticBody3D

var main = null
var health := 60.0
var alive := true
var phase := 0.0
var attack_cooldown := 1.0
var rotors: Array = []

func setup(p_main, p_position: Vector3) -> void:
	main = p_main
	position = p_position
	phase = randf() * TAU
	_build()

func _build() -> void:
	var shape := BoxShape3D.new()
	shape.size = Vector3(1.8, 0.8, 1.5)
	var collision := CollisionShape3D.new()
	collision.shape = shape
	add_child(collision)
	var body := MeshInstance3D.new()
	var sphere := SphereMesh.new()
	sphere.radius = 0.62
	sphere.height = 1.24
	body.mesh = sphere
	body.material_override = main.mat_dark_metal
	body.scale = Vector3(1.25, 0.55, 1.0)
	add_child(body)
	var eye := MeshInstance3D.new()
	var eye_mesh := SphereMesh.new()
	eye_mesh.radius = 0.16
	eye_mesh.height = 0.32
	eye.mesh = eye_mesh
	eye.material_override = main.mat_red
	eye.position = Vector3(0, -0.08, 0.57)
	add_child(eye)
	for x in [-0.85, 0.85]:
		for z in [-0.65, 0.65]:
			main.add_box(self, Vector3(0.75, 0.09, 0.12), Vector3(x * 0.55, 0, z * 0.55), main.mat_metal, false)
			var rotor := MeshInstance3D.new()
			var rotor_mesh := CylinderMesh.new()
			rotor_mesh.top_radius = 0.48
			rotor_mesh.bottom_radius = 0.48
			rotor_mesh.height = 0.035
			rotor_mesh.radial_segments = 16
			rotor.mesh = rotor_mesh
			rotor.material_override = main.mat_dark_metal
			rotor.position = Vector3(x, 0.12, z)
			add_child(rotor)
			rotors.append(rotor)
	var light := OmniLight3D.new()
	light.position = Vector3(0, -0.2, 0.5)
	light.light_color = Color("ff5544")
	light.light_energy = 1.2
	light.omni_range = 5.0
	add_child(light)

func _process(delta: float) -> void:
	if main == null or not main.playing:
		return
	phase += delta * 12.0
	for rotor in rotors:
		rotor.rotation.y += delta * 35.0
	if not alive:
		position.y = maxf(0.35, position.y - delta * 5.0)
		rotation.z += delta * 4.0
		return
	position.y = 4.0 + sin(phase * 0.23) * 0.65
	var to_player: Vector3 = main.player.position - position
	if to_player.length() > 0.1:
		look_at(main.player.position, Vector3.UP)
	attack_cooldown -= delta
	if to_player.length() < 24.0 and attack_cooldown <= 0.0:
		main.damage_player(4.0)
		attack_cooldown = randf_range(1.8, 2.8)

func take_damage(amount: float, _from_position: Vector3 = Vector3.ZERO) -> void:
	if not alive:
		return
	health -= amount
	if health <= 0.0:
		alive = false
		collision_layer = 0
		main.on_drone_destroyed(self)
