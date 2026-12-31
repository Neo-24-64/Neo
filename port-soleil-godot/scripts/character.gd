extends CharacterBody3D

var main = null
var role := "civil"
var display_name := "Habitant"
var health := 100.0
var alive := true
var vehicle = null
var home_vehicle = null
var home := Vector3.ZERO
var target := Vector3.ZERO
var state := "idle"
var state_timer := 0.0
var attack_cooldown := 0.0
var rng := RandomNumberGenerator.new()

func setup(p_main, p_position: Vector3, p_role: String, p_name: String) -> void:
	main = p_main
	position = p_position
	role = p_role
	display_name = p_name
	home = p_position
	target = p_position
	rng.seed = int(abs(p_position.x * 13.0 + p_position.z * 7.0)) + 100
	_build()

func _build() -> void:
	var capsule := CapsuleShape3D.new()
	capsule.radius = 0.35
	capsule.height = 1.8
	var collision := CollisionShape3D.new()
	collision.shape = capsule
	collision.position.y = 0.9
	add_child(collision)
	var shirt_color := Color("263d52") if role == "police" else Color("9a6550")
	var shirt: StandardMaterial3D = main.make_material(shirt_color, 0.92, 0.0)
	main.add_box(self, Vector3(0.68, 0.72, 0.36), Vector3(0, 1.18, 0), shirt, false)
	var head := MeshInstance3D.new()
	var sphere := SphereMesh.new()
	sphere.radius = 0.27
	sphere.height = 0.54
	head.mesh = sphere
	head.material_override = main.mat_skin
	head.position = Vector3(0, 1.76, 0)
	add_child(head)
	main.add_box(self, Vector3(0.23, 0.72, 0.26), Vector3(-0.19, 0.46, 0), main.mat_pants, false)
	main.add_box(self, Vector3(0.23, 0.72, 0.26), Vector3(0.19, 0.46, 0), main.mat_pants, false)
	main.add_box(self, Vector3(0.2, 0.62, 0.22), Vector3(-0.46, 1.12, 0), shirt, false)
	main.add_box(self, Vector3(0.2, 0.62, 0.22), Vector3(0.46, 1.12, 0), shirt, false)
	main.add_box(self, Vector3(0.56, 0.12, 0.38), Vector3(0, 1.52, 0), main.mat_fabric, false)
	if role == "police":
		main.add_box(self, Vector3(0.58, 0.12, 0.58), Vector3(0, 2.01, 0), main.mat_dark_metal, false)
		main.add_box(self, Vector3(0.18, 0.16, 0.04), Vector3(-0.2, 1.28, 0.2), main.mat_cyan, false)

func _physics_process(delta: float) -> void:
	if main == null or not main.playing:
		return
	if not alive:
		rotation.z = lerpf(rotation.z, 1.35, delta * 3.0)
		return
	if vehicle != null:
		return
	attack_cooldown = maxf(0.0, attack_cooldown - delta)
	state_timer -= delta
	var to_player: Vector3 = main.player.position - position
	to_player.y = 0.0
	var distance_to_player: float = to_player.length()
	var move_speed := 0.0
	if state == "returning":
		if home_vehicle != null and home_vehicle.driver == null:
			target = home_vehicle.position
			move_speed = 4.2
			if position.distance_to(home_vehicle.position) < 2.5:
				home_vehicle.enter_character(self)
				return
		else:
			state = "idle"
	elif role == "police" and distance_to_player < 28.0:
		state = "chase"
		target = main.player.position
		move_speed = 3.8 if distance_to_player > 5.0 else 0.0
		if distance_to_player < 2.1 and attack_cooldown <= 0.0:
			main.damage_player(7.0)
			attack_cooldown = 1.1
	elif state == "flee" and distance_to_player < 32.0:
		target = position - to_player.normalized() * 10.0
		move_speed = 4.8
	elif role == "police" and home_vehicle != null and home_vehicle.driver == null:
		state = "returning"
	else:
		if state == "chase" or state == "flee":
			state = "idle"
		if state_timer <= 0.0 or position.distance_to(target) < 1.5:
			state_timer = rng.randf_range(3.0, 8.0)
			var angle := rng.randf_range(0.0, TAU)
			target = home + Vector3(cos(angle), 0.0, sin(angle)) * rng.randf_range(3.0, 10.0)
		move_speed = 1.15 if position.distance_to(target) > 1.0 else 0.0
	var direction := target - position
	direction.y = 0.0
	if direction.length() > 0.15 and move_speed > 0.0:
		direction = direction.normalized()
		velocity.x = direction.x * move_speed
		velocity.z = direction.z * move_speed
		rotation.y = atan2(direction.x, direction.z)
	else:
		velocity.x = 0.0
		velocity.z = 0.0
	if not is_on_floor():
		velocity.y -= 20.0 * delta
	else:
		velocity.y = -0.5
	move_and_slide()

func take_damage(amount: float, from_position: Vector3) -> void:
	if not alive:
		return
	health -= amount
	if health <= 0.0:
		die()
	else:
		state = "chase" if role == "police" else "flee"
		rotation.y = atan2(position.x - from_position.x, position.z - from_position.z)

func die() -> void:
	if not alive:
		return
	alive = false
	state = "dead"
	collision_layer = 0
	if vehicle != null:
		var old_vehicle = vehicle
		vehicle = null
		old_vehicle.exit_character(self)
	main.on_character_destroyed(self)

func enter_vehicle(p_vehicle) -> void:
	vehicle = p_vehicle
	visible = false
	velocity = Vector3.ZERO
	collision_layer = 0
	collision_mask = 0

func exit_vehicle(p_position: Vector3) -> void:
	vehicle = null
	visible = true
	position = p_position
	state = "idle"
	rotation.z = 0.0
	collision_layer = 1 if alive else 0
	collision_mask = 1 if alive else 0
