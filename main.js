const canvas = document.getElementById("sky");
const ctx = canvas.getContext("2d");

function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;

    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(dpr, dpr);
	frame()
}

window.addEventListener("resize", resizeCanvas);

resizeCanvas();

function clear() {
    ctx.fillStyle = "#CDA26B";
    ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
}

function drawHexagon(cx, cy, radius) {
    const sides = 6;

    ctx.strokeStyle = "#1B1212";
    ctx.lineWidth = 1;

    ctx.beginPath();

    for (let i = 0; i < sides; i++) {
        const angle = (-Math.PI / 2) + (i * Math.PI * 2 / sides);

        const x = cx + Math.cos(angle) * radius;
        const y = cy + Math.sin(angle) * radius;

        if (i === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
    }

    ctx.closePath();
    ctx.stroke();
}

function writeCardinal(cx, cy, radius, orientation = 1) {
    const hexRadius = radius * 2 / Math.sqrt(3);
    const textRadius = hexRadius + 20; // un peu à l'extérieur

    const labels = [
        "Aris",
        "Lux",
        "Vesper",
        "Sura",
        "Ombre",
        "Aube",
    ];

	ctx.font = "bold 24px 'Ballet'";
	ctx.textAlign = "center";
    for (let i = 0; i < 6; i++) {
        const angle = i * (Math.PI * 2 / 6) * orientation;
		ctx.save();
		ctx.translate(cx, cy);
		ctx.rotate(angle);
		ctx.fillText(labels[i], 0, -radius);
		ctx.restore();
    }
}

function normalize(v)
{
	const norm = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
	return {x: v.x / norm, y: v.y / norm, z: v.z / norm}
}

function cross(v,u)
{
	return {
		x: v.y * u.z - v.z * u.y,
		y: v.z * u.x - v.x * u.z,
		z: v.x * u.y - v.y * u.x
	}
}

function scale(v, r)
{
	v = normalize(v)
	return {x: v.x * r, y: v.y * r, z: v.z * r}
}

function project(p, w_cx, cy, radius)
{
	const epsilon = .01;
	let ret = []
	if (p.z >= -epsilon) {
		const cx = w_cx - radius;
		const x = p.x / (1 + p.z);
		const y = p.y / (1 + p.z);
		ret.push({
			x: cx + x * radius,
			y: cy + y * radius,
			hemi: "high"
		});
	}
	if (p.z <= epsilon) {
		const cx = w_cx + radius;
		const x = p.x / (1 - p.z);
		const y = p.y / (1 - p.z);
		ret.push({
			x: cx - x * radius,
			y: cy + y * radius,
			hemi: "low"
		});
	}
	return ret;
}

function asteride(center, angular_radius, color, canvas_center, canvas_radius) 
{
	ctx.strokeStyle = color
		ctx.fillStyle = color
		let high_points = []
		let low_points = []
		for (let i = 0; i < 128; i++)
		{	
			const t = 2 * Math.PI * i / 128;
			const p = sphereCirclePoint(center, angular_radius, t);	
			const projected_points = project(p, canvas_center.x, canvas_center.y, canvas_radius);
			if (!projected_points) continue;
			for (let p of projected_points)
			{
				if (p.hemi === "high")
				{
					if (high_points.length < 2) {high_points.push(p); continue;}
					const first_dist
						= Math.sqrt(Math.pow((p.x - high_points[0].x), 2)
							+ Math.pow((p.y - high_points[0].y), 2));
					const last_dist
						= Math.sqrt(Math.pow((p.x - high_points[high_points.length - 1].x), 2)
							+ Math.pow((p.y - high_points[high_points.length - 1].y), 2));
					console.log(p, high_points[0], high_points[high_points.length - 1], first_dist, last_dist, first_dist < last_dist)	
					if (first_dist < last_dist)
						high_points.splice(0, 0, p);
					else
						high_points.push(p);
				}
				else
				{
					if (low_points.length < 2) {low_points.push(p); continue;}
						const first_dist
						= Math.pow((p.x - low_points[0].x), 2)
							+ Math.pow((p.y - low_points[0].y), 2);
					const last_dist
						= Math.pow((p.x - low_points[low_points.length - 1].x), 2)
							+ Math.pow((p.y - low_points[low_points.length - 1].y), 2);
					if (first_dist < last_dist)
						low_points.splice(0, 0, p);
					else
						low_points.push(p);

				}
			}
		}
	console.log(high_points, low_points)
		if (high_points.length >= 2)
		{
			ctx.beginPath();
			ctx.moveTo(high_points[0].x, high_points[0].y);
			for (let i = 1; i < high_points.length; i++)
			{
				ctx.lineTo(high_points[i].x, high_points[i].y);
			}
			ctx.stroke();
		}

		if (low_points.length >= 2)
		{
			ctx.beginPath();
			ctx.moveTo(low_points[0].x, low_points[0].y);
			for (let i = 1; i < low_points.length; i++)
			{
				ctx.lineTo(low_points[i].x, low_points[i].y);
			}
			ctx.stroke();
		}	

}

function sphereCirclePoint(center, angularRadius, t)
{
    const a = Math.abs(center.z) < 0.9
        ? {x:0, y:0, z:1}
        : {x:1, y:0, z:0};

    const u = normalize(cross(center, a));
    const v = cross(center, u);

    const cr = Math.cos(angularRadius);
    const sr = Math.sin(angularRadius);

    const ct = Math.cos(t);
    const st = Math.sin(t);

    return {
        x: cr * center.x + sr * (ct * u.x + st * v.x),
        y: cr * center.y + sr * (ct * u.y + st * v.y),
        z: cr * center.z + sr * (ct * u.z + st * v.z)
    };
}

function drawSky() {
    const w = window.innerWidth;
    const h = window.innerHeight;

	const radius = Math.min(h / 2, w / 4) * 0.9;
	const center_x = w / 2;
	const center_y = radius * 2 / Math.sqrt(3);

	ctx.fillStyle = "#191970";
	ctx.lineWidth = 1;

	ctx.beginPath();
	ctx.arc(center_x - radius, center_y, radius, 0, 2 * Math.PI);
	ctx.fill();
    drawHexagon(center_x - radius, center_y, radius * 2 / Math.sqrt(3));	
	writeCardinal(center_x - radius, center_y, radius + 5);

	ctx.beginPath();
	ctx.arc(center_x + radius, center_y, radius, 0, 2 * Math.PI);
	ctx.fill();
    drawHexagon(center_x + radius, center_y, radius * 2 / Math.sqrt(3));	
	writeCardinal(center_x + radius, center_y, radius + 5, -1);

	for (let i = 0; i < 10000; i++)
	{
		const p = normalize({
			x: 2 * Math.random() - 1,
			y: 2 * Math.random() - 1,
			z: 2 * Math.random() - 1,
		})
		const projected = project(p, center_x, center_y, radius);
		ctx.fillStyle = "#ffffff";
		for (let p of projected)
		{
			ctx.beginPath()
			ctx.arc(p.x, p.y, Math.pow(Math.random(), 2), 0, 2 + Math.PI)
			ctx.fill()
		}
	}

	{
		ctx.strokeStyle = "LightSkyBlue"
		ctx.fillStyle = "LightSkyBlue"
		let high_points = []
		let low_points = []
		for (let i = 0; i < 128; i++)
		{	
			const theta = Math.PI * 2 * i / 128;
			const phi = -1 * Math.PI / 6;
			const p = {
				x: Math.cos(theta) * Math.cos(phi),
				y: Math.cos(theta) * Math.sin(phi),
				z: Math.sin(theta),
			}
			const projected_points = project(p, center_x, center_y, radius);
			if (!projected_points) continue;
			high_points = projected_points.filter(p => p.hemi == "high").concat(high_points)	
			low_points = projected_points.filter(p => p.hemi == "low").concat(low_points)	
		}
		ctx.beginPath();
		ctx.moveTo(high_points[0].x, high_points[0].y);
		for (let i = 1; i < high_points.length; i++)
		{
			ctx.lineTo(high_points[i].x, high_points[i].y);
		}
		ctx.stroke();

		ctx.beginPath();
		ctx.moveTo(low_points[0].x, low_points[0].y);
		for (let i = 1; i < low_points.length; i++)
		{
			ctx.lineTo(low_points[i].x, low_points[i].y);
		}
		ctx.stroke();
	}

	{
		ctx.strokeStyle = "LightPink"
		ctx.fillStyle = "LightPink"
		let high_points = []
		let low_points = []
		for (let i = 0; i < 128; i++)
		{	
			const theta = Math.PI * 2 * i / 128;
			const phi = -5 * Math.PI / 6;
			const p = {
				x: Math.cos(theta) * Math.cos(phi),
				y: Math.cos(theta) * Math.sin(phi),
				z: Math.sin(theta),
			}
			const projected_points = project(p, center_x, center_y, radius);
			if (!projected_points) continue;
			high_points = projected_points.filter(p => p.hemi == "high").concat(high_points)	
			low_points = projected_points.filter(p => p.hemi == "low").concat(low_points)	
		}
		ctx.beginPath();
		ctx.moveTo(high_points[0].x, high_points[0].y);
		for (let i = 1; i < high_points.length; i++)
		{
			ctx.lineTo(high_points[i].x, high_points[i].y);
		}
		ctx.stroke();

		ctx.beginPath();
		ctx.moveTo(low_points[0].x, low_points[0].y);
		for (let i = 1; i < low_points.length; i++)
		{
			ctx.lineTo(low_points[i].x, low_points[i].y);
		}
		ctx.stroke();
	}

	asteride(normalize({x: 1, y: 0, z: Math.cos(3 * Math.PI / 7)}), 3 * Math.PI / 7, "Cyan", {x: center_x, y: center_y}, radius);

	ctx.strokeStyle = "#1B1212";
	ctx.beginPath();
	ctx.arc(center_x - radius, center_y, radius, 0, 2 * Math.PI);
	ctx.stroke();
	ctx.beginPath();
	ctx.arc(center_x + radius, center_y, radius, 0, 2 * Math.PI);
	ctx.stroke();

	ctx.font = "bold 60px 'Ballet'";
	ctx.fillStyle = "#191970"
	ctx.textAlign = "center";
	ctx.fillText("Carte Célèste", center_x, 60);
	ctx.fillText("d' Oresa", center_x, 120);
}

function frame() {
    clear();
    drawSky();
}

frame();
