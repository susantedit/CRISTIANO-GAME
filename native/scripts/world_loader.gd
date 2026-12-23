class_name WorldLoader
extends Node3D
## Builds a scene written by tools/export-worlds.js (scene.json, scene.bin, *.tex).
## Three.js and Godot share axes (Y up, -Z forward). Triangle order and texture V run the other way, so both are turned here.

var info: Dictionary
var bin: PackedByteArray
var mats: Array[Material] = []
var ground: PackedFloat32Array
var texture_cap := 1024

func open(world_name: String, cap: int = 1024) -> bool:
	texture_cap = cap
	var dir := "res://assets/worlds/%s/" % world_name
	var text := FileAccess.get_file_as_string(dir + "scene.json")
	if text.is_empty():
		push_error("No scene called " + world_name)
		return false
	info = JSON.parse_string(text)
	bin = FileAccess.get_file_as_bytes(dir + "scene.bin").decompress_dynamic(-1, FileAccess.COMPRESSION_GZIP)
	var tex: Array[Texture2D] = []
	for t: Dictionary in info.textures:
		var im := Image.new()
		im.load_webp_from_buffer(FileAccess.get_file_as_bytes(dir + str(t.file)))
		if im.get_width() > texture_cap or im.get_height() > texture_cap:
			var k := float(texture_cap) / maxf(im.get_width(), im.get_height())
			im.resize(maxi(1, int(im.get_width() * k)), maxi(1, int(im.get_height() * k)), Image.INTERPOLATE_LANCZOS)
		im.generate_mipmaps()
		tex.append(ImageTexture.create_from_image(im))
	for m: Dictionary in info.materials:
		mats.append(_material(m, tex))
	for m: Dictionary in info.meshes:
		if m.visible:
			_mesh(m)
	var g: Dictionary = info.ground
	ground = _floats(g.at)
	bin = PackedByteArray()
	return true

func _floats(a: Array) -> PackedFloat32Array:
	return bin.slice(int(a[0]), int(a[0]) + int(a[1]) * 4).to_float32_array()

func _material(m: Dictionary, tex: Array[Texture2D]) -> StandardMaterial3D:
	var s := StandardMaterial3D.new()
	s.albedo_color = Color.html(str(m.color)) if m.color != null else Color(0.5, 0.5, 0.5)
	s.roughness = float(m.rough)
	s.metallic = float(m.metal)
	if m.kind != "standard":
		s.metallic_specular = 0.0
	if m.kind == "basic":
		s.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	s.vertex_color_use_as_albedo = bool(m.vc)
	s.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	var i := int(m.map)
	if i >= 0:
		var t: Dictionary = info.textures[i]
		s.albedo_texture = tex[i]
		s.texture_repeat = bool(t.wrap)
		var up := bool(t.flipY)
		s.uv1_scale = Vector3(t.repeat[0], -float(t.repeat[1]) if up else float(t.repeat[1]), 1)
		s.uv1_offset = Vector3(t.offset[0], 1.0 - float(t.offset[1]) if up else float(t.offset[1]), 0)
	if float(m.cut) > 0.0:
		s.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
		s.alpha_scissor_threshold = float(m.cut)
	elif m.transparent:
		s.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		s.albedo_color.a = float(m.alpha)
	if m.add:
		s.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	if int(m.side) == 2:
		s.cull_mode = BaseMaterial3D.CULL_DISABLED
	elif int(m.side) == 1:
		s.cull_mode = BaseMaterial3D.CULL_FRONT
	if m.emissive != null and Color.html(str(m.emissive)).get_luminance() > 0.0:
		s.emission_enabled = true
		s.emission = Color.html(str(m.emissive))
		s.emission_energy_multiplier = float(m.power)
		if int(m.glow) >= 0:
			s.emission_texture = tex[int(m.glow)]
	return s

func _mesh(m: Dictionary) -> void:
	var p := _floats(m.pos)
	var count := p.size() / 3
	var verts := PackedVector3Array()
	verts.resize(count)
	for i in count:
		verts[i] = Vector3(p[i * 3], p[i * 3 + 1], p[i * 3 + 2])
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = verts
	if m.has("nor"):
		var q := _floats(m.nor)
		var normals := PackedVector3Array()
		normals.resize(count)
		for i in count:
			normals[i] = Vector3(q[i * 3], q[i * 3 + 1], q[i * 3 + 2])
		arrays[Mesh.ARRAY_NORMAL] = normals
	if m.has("uv"):
		var q := _floats(m.uv)
		var uv := PackedVector2Array()
		uv.resize(count)
		for i in count:
			uv[i] = Vector2(q[i * 2], q[i * 2 + 1])
		arrays[Mesh.ARRAY_TEX_UV] = uv
	if m.has("col"):
		var q := _floats(m.col)
		var col := PackedColorArray()
		col.resize(count)
		for i in count:
			col[i] = Color(q[i * 3], q[i * 3 + 1], q[i * 3 + 2])
		arrays[Mesh.ARRAY_COLOR] = col
	var all := bin.slice(int(m.idx[0]), int(m.idx[0]) + int(m.idx[1]) * 4).to_int32_array()
	var mesh := ArrayMesh.new()
	for part: Array in m.parts:
		var ix := all.slice(int(part[0]), int(part[0]) + int(part[1]))
		for i in range(0, ix.size() - 2, 3):
			var k := ix[i + 1]
			ix[i + 1] = ix[i + 2]
			ix[i + 2] = k
		if ix.is_empty():
			continue
		arrays[Mesh.ARRAY_INDEX] = ix
		mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
		mesh.surface_set_material(mesh.get_surface_count() - 1, mats[int(part[2])])
	var node: GeometryInstance3D
	if m.has("inst"):
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.use_colors = bool(m.icol)
		mm.mesh = mesh
		mm.instance_count = int(m.n)
		mm.buffer = _floats(m.inst)
		if m.icol:
			for i in mesh.get_surface_count():
				(mesh.surface_get_material(i) as StandardMaterial3D).vertex_color_use_as_albedo = true
		var mi := MultiMeshInstance3D.new()
		mi.multimesh = mm
		node = mi
	else:
		var mi := MeshInstance3D.new()
		mi.mesh = mesh
		node = mi
	node.name = str(m.name) if str(m.name) != "" else "part"
	var e: Array = m.matrix
	node.transform = Transform3D(Vector3(e[0], e[1], e[2]), Vector3(e[4], e[5], e[6]), Vector3(e[8], e[9], e[10]), Vector3(e[12], e[13], e[14]))
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if m.cast else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(node)

func height(x: float, z: float) -> float:
	var g: Dictionary = info.ground
	var nx := int(g.nx)
	var u := clampf((x - float(g.x0)) / float(g.step), 0, nx - 1.001)
	var v := clampf((z - float(g.z0)) / float(g.step), 0, int(g.nz) - 1.001)
	var i := int(u)
	var j := int(v)
	var a := lerpf(ground[j * nx + i], ground[j * nx + i + 1], u - i)
	var b := lerpf(ground[(j + 1) * nx + i], ground[(j + 1) * nx + i + 1], u - i)
	return lerpf(a, b, v - j)

## Pushes a point of radius r out of everything solid and keeps it inside the world.
func solve(p: Vector3, r: float) -> Vector3:
	for c: Dictionary in info.colliders:
		if float(c.h) < 0.4:
			continue
		var dx := p.x - float(c.x)
		var dz := p.z - float(c.z)
		if c.type == "circle":
			var d := sqrt(dx * dx + dz * dz)
			var w := float(c.r) + r
			if d < w and d > 0.0001:
				p.x += dx / d * (w - d)
				p.z += dz / d * (w - d)
			continue
		var s := sin(float(c.rot))
		var q := cos(float(c.rot))
		var lx := dx * q - dz * s
		var lz := dx * s + dz * q
		var ox := float(c.hx) + r - absf(lx)
		var oz := float(c.hz) + r - absf(lz)
		if ox > 0.0 and oz > 0.0:
			if ox < oz:
				lx += ox * (1.0 if lx >= 0.0 else -1.0)
			else:
				lz += oz * (1.0 if lz >= 0.0 else -1.0)
			p.x = float(c.x) + lx * q + lz * s
			p.z = float(c.z) - lx * s + lz * q
	var b: Dictionary = info.bounds
	p.x = clampf(p.x, float(b.x0) + r, float(b.x1) - r)
	p.z = clampf(p.z, float(b.z0) + r, float(b.z1) - r)
	return p
