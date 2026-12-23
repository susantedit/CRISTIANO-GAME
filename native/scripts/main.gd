extends Node3D
## First native slice: load one exported scene, light it like the web game, walk through it by keys or touch.
var world: WorldLoader
var cam := Camera3D.new()
var body := MeshInstance3D.new()
var pos := Vector3.ZERO
var yaw := 0.0
var pitch := -0.14
var stick := Vector2.ZERO
var stick_finger := -1
var stick_from := Vector2.ZERO
var look_finger := -1
var label := Label.new()
var shot := ""

func _ready() -> void:
	var pick := "street"
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--world="):
			pick = a.trim_prefix("--world=")
		if a.begins_with("--shot="):
			shot = a.trim_prefix("--shot=")
	var t0 := Time.get_ticks_msec()
	world = WorldLoader.new()
	add_child(world)
	if not world.open(pick):
		return
	_light()
	var sp: Dictionary = world.info.spawn
	pos = Vector3(sp.x, 0, sp.z)
	yaw = float(sp.yaw)
	var c := CapsuleMesh.new()
	c.radius = 0.24
	c.height = 1.35
	body.mesh = c
	add_child(body)
	cam.fov = 58
	cam.far = 2600
	add_child(cam)
	var ui := CanvasLayer.new()
	label.position = Vector2(24, 20)
	ui.add_child(label)
	add_child(ui)
	print("scene ", pick, " ready in ", Time.get_ticks_msec() - t0, " ms")
	if shot != "":
		await get_tree().create_timer(4.0).timeout
		print("fps ", Engine.get_frames_per_second())
		get_viewport().get_texture().get_image().save_png(shot)
		get_tree().quit()

func _light() -> void:
	var l: Dictionary = world.info.light
	var k: Dictionary = world.info.sky
	var sun := DirectionalLight3D.new()
	var d := Vector3(l.sunDir[0], maxf(float(l.sunDir[1]), 0.35), l.sunDir[2]).normalized()
	sun.look_at_from_position(d, Vector3.ZERO)
	sun.light_color = Color.html(str(l.get("sunColor", "#ffffff")))
	sun.light_energy = float(l.get("sun", 0.8))
	sun.shadow_enabled = true
	sun.directional_shadow_max_distance = 40
	add_child(sun)
	var e := Environment.new()
	var sm := ProceduralSkyMaterial.new()
	sm.sky_top_color = Color.html(str(k.top))
	sm.sky_horizon_color = Color.html(str(k.horizon))
	sm.ground_bottom_color = Color.html(str(k.bottom))
	sm.ground_horizon_color = Color.html(str(k.horizon))
	var sky := Sky.new()
	sky.sky_material = sm
	e.background_mode = Environment.BG_SKY
	e.sky = sky
	e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	e.ambient_light_color = Color.html(str(l.get("hemiSky", "#9fb4c8")))
	e.ambient_light_energy = float(l.get("hemi", 0.5))
	e.tonemap_mode = Environment.TONE_MAPPER_ACES
	e.tonemap_exposure = float(l.get("exposure", 1.05))
	e.tonemap_white = 16.0
	e.fog_enabled = true
	e.fog_light_color = Color.html(str(l.get("fog", "#101418")))
	e.fog_density = float(l.get("fogDensity", 0.003))
	var we := WorldEnvironment.new()
	we.environment = e
	add_child(we)

func _unhandled_input(ev: InputEvent) -> void:
	var half := get_viewport().get_visible_rect().size.x * 0.45
	if ev is InputEventScreenTouch:
		if ev.pressed and ev.position.x < half and stick_finger < 0:
			stick_finger = ev.index
			stick_from = ev.position
		elif ev.pressed and look_finger < 0:
			look_finger = ev.index
		elif not ev.pressed:
			if ev.index == stick_finger:
				stick_finger = -1
				stick = Vector2.ZERO
			if ev.index == look_finger:
				look_finger = -1
	elif ev is InputEventScreenDrag:
		if ev.index == stick_finger:
			stick = ((ev.position - stick_from) / 90.0).limit_length(1.0)
		elif ev.index == look_finger:
			_look(ev.relative)
	elif ev is InputEventMouseMotion and Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT):
		_look(ev.relative)

func _look(r: Vector2) -> void:
	yaw -= r.x * 0.004
	pitch = clampf(pitch - r.y * 0.003, -0.75, 0.5)

func _process(dt: float) -> void:
	if world == null or world.ground.is_empty():
		return
	var m := stick
	m.x += float(Input.is_physical_key_pressed(KEY_D)) - float(Input.is_physical_key_pressed(KEY_A))
	m.y += float(Input.is_physical_key_pressed(KEY_S)) - float(Input.is_physical_key_pressed(KEY_W))
	m = m.limit_length(1.0)
	var speed := 7.0 if Input.is_physical_key_pressed(KEY_SHIFT) or stick.length() > 0.95 else 3.6
	pos += (Vector3(m.x, 0, m.y) * speed * dt).rotated(Vector3.UP, yaw)
	pos = world.solve(pos, 0.3)
	pos.y = world.height(pos.x, pos.z)
	body.position = pos + Vector3(0, 0.68, 0)
	var head := pos + Vector3(0, 1.2, 0)
	var back := Vector3(0, 0, 1).rotated(Vector3.RIGHT, pitch).rotated(Vector3.UP, yaw)
	cam.position = head + back * 4.0
	cam.position.y = maxf(cam.position.y, world.height(cam.position.x, cam.position.z) + 0.25)
	cam.rotation = Vector3(pitch, yaw, 0)
	label.text = "%d fps" % Engine.get_frames_per_second()
