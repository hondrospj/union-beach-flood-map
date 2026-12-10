// The switch controls the crest annotation. Water depths always use the full terrain.
const unionBeachDune = (() => {
  const toggle = document.getElementById("duneToggle");
  const maps = new Map();
  let selected = true;
  let glMap;
  let loading;
  const source = "./assets/shorefront/dune-crest.geojson";

  function geometry() {
    if (!loading) {
      loading = fetch(source).then(response => {
        if (!response.ok) throw new Error("Dune alignment unavailable");
        return response.json();
      }).catch(error => {
        loading = null;
        throw error;
      });
    }
    return loading;
  }

  async function draw(mapInstance) {
    if (!selected) {
      maps.get(mapInstance)?.remove();
      return;
    }
    try {
      const feature = await geometry();
      if (!selected) return;
      let layer = maps.get(mapInstance);
      if (!layer) {
        const outline = { pane: "dunePane", interactive: false, smoothFactor: 0 };
        layer = L.layerGroup([
          L.geoJSON(feature, { ...outline, style: { color: "#fff", weight: 5, opacity: .92 } }),
          L.geoJSON(feature, { ...outline, style: { color: "#66451e", weight: 2.5, dashArray: "7 4" } })
        ]);
        maps.set(mapInstance, layer);
      }
      layer.addTo(mapInstance);
      document.getElementById("duneLayerStatus").textContent = "";
    } catch (error) {
      document.getElementById("duneLayerStatus").textContent = "Crest outline unavailable. Toggle to retry.";
      console.warn(error);
    }
  }

  function draw3d() {
    if (!glMap?.getStyle()?.layers) return;
    if (!glMap.getSource("union-dune")) glMap.addSource("union-dune", { type: "geojson", data: source });
    if (!glMap.getLayer("union-dune-line")) {
      glMap.addLayer({ id: "union-dune-line", type: "line", source: "union-dune",
        paint: { "line-color": "#66451e", "line-width": 3, "line-dasharray": [3, 1.5] } });
    }
    glMap.setLayoutProperty("union-dune-line", "visibility", selected ? "visible" : "none");
  }

  toggle.addEventListener("click", () => {
    selected = !selected;
    toggle.setAttribute("aria-checked", String(selected));
    toggle.classList.toggle("on", selected);
    for (const mapInstance of maps.keys()) draw(mapInstance);
    if (glMap?.getLayer("union-dune-line")) draw3d();
  });

  return {
    install(mapInstance) {
      mapInstance.createPane("dunePane").style.zIndex = "646";
      mapInstance.getPane("dunePane").style.pointerEvents = "none";
      maps.set(mapInstance, null);
      draw(mapInstance);
    },
    install3d(mapInstance) {
      glMap = mapInstance;
      mapInstance.on("style.load", draw3d);
    }
  };
})();
