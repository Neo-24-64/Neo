extends SceneTree

var game = null

func _initialize() -> void:
	call_deferred("_run")

func _run() -> void:
	game = load("res://scenes/main.tscn").instantiate()
	root.add_child(game)
	await process_frame
	await process_frame
	if game.drones.size() != 3:
		push_error("Trois drones attendus")
		quit(1)
		return
	var ammo_before: int = game.ammo
	game.shoot()
	if game.ammo != ammo_before - 1:
		push_error("Le tir doit consommer une munition")
		quit(1)
		return
	game.drones[0].take_damage(60.0, Vector3.ZERO)
	if game.kills != 1:
		push_error("La destruction du drone doit incrémenter la mission")
		quit(1)
		return
	var vehicle = game.vehicles[0]
	game.player.position = vehicle.position
	game.interact()
	if game.driving_vehicle != vehicle:
		push_error("Le joueur doit entrer dans le véhicule")
		quit(1)
		return
	game.interact()
	if game.driving_vehicle != null:
		push_error("Le joueur doit sortir du véhicule")
		quit(1)
		return
	print("SMOKE_OK")
	quit(0)
