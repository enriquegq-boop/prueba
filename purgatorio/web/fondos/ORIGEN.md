# De dónde salen los fondos

Son fotos y escaneos reales de dominio público ([CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/deed.es)) de Poly Haven y ambientCG. Las nubes están recortadas de la foto de un cielo. La montaña, la pradera, la corteza y la caverna se esculpieron en Blender y se cubrieron con los escaneos.

| Lámina | Material |
| --- | --- |
| banco, nubes, copo | [Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky), de Greg Zaal y Jarod Guest |
| sierra | [Cliff Side](https://polyhaven.com/a/cliff_side), de James Ray Cock, Jenelle van Heerden y Dario Barresi; [Aerial Grass Rock](https://polyhaven.com/a/aerial_grass_rock), de Rob Tuytel |
| monte | [Cliff Side](https://polyhaven.com/a/cliff_side); [Aerial Grass Rock](https://polyhaven.com/a/aerial_grass_rock); [Fir Sapling Medium](https://polyhaven.com/a/fir_sapling_medium), de Rob Tuytel y Rico Cilliers; [Searsia Lucida](https://polyhaven.com/a/searsia_lucida), de James Ray Cock y Jenelle van Heerden; [Jacaranda Tree](https://polyhaven.com/a/jacaranda_tree), de Rob Tuytel y Rico Cilliers |
| suelo | [Rock Face 03](https://polyhaven.com/a/rock_face_03), de Dario Barresi y Rico Cilliers; [Brown Mud Rocks 01](https://polyhaven.com/a/brown_mud_rocks_01), de Rob Tuytel; [Forest Ground 04](https://polyhaven.com/a/forest_ground_04), [Grass Medium 01](https://polyhaven.com/a/grass_medium_01), [Celandine 01](https://polyhaven.com/a/celandine_01), [Dandelion 01](https://polyhaven.com/a/dandelion_01) y [Fern 02](https://polyhaven.com/a/fern_02), de Rob Tuytel y Rico Cilliers; [Grass Medium 02](https://polyhaven.com/a/grass_medium_02) y [Grass Bermuda 01](https://polyhaven.com/a/grass_bermuda_01), de Rico Cilliers; [Flower Gazania](https://polyhaven.com/a/flower_gazania), de James Ray Cock y Jenelle van Heerden; [Rock Moss Set 01](https://polyhaven.com/a/rock_moss_set_01) y [02](https://polyhaven.com/a/rock_moss_set_02), de Kless Gyzen; [Root Cluster 01](https://polyhaven.com/a/root_cluster_01), de Jenelle van Heerden y Rico Cilliers; [Single Root](https://polyhaven.com/a/single_root), de Jenelle van Heerden; [Fir Sapling Medium](https://polyhaven.com/a/fir_sapling_medium) y [Searsia Lucida](https://polyhaven.com/a/searsia_lucida) |
| hondo, cueva, roca | [Rock Face 03](https://polyhaven.com/a/rock_face_03), de Dario Barresi y Rico Cilliers |
| lava | [Lava 001](https://ambientcg.com/a/Lava001) y [Lava 004](https://ambientcg.com/a/Lava004), de Lennart Demes (ambientCG) |
| madera | [Wood Planks](https://polyhaven.com/a/wood_planks), de Amal Kumar |
| cuerno | esculpido para el juego |

## Para rehacerlos

Los guiones están en `receta/`. Hace falta Python 3.13 con `bpy numpy scipy scikit-image numba opencv-python-headless pillow OpenEXR`. Todo se baja y se arma en la carpeta `TALLER` (por defecto `taller/`), que no va al repositorio.

```sh
cd receta && export TALLER=$PWD/taller && mkdir -p taller/z taller/out taller/arte
python baja.py hdr 16k kloofendal_48d_partly_cloudy_puresky
python baja.py gltf 1k celandine_01 dandelion_01 fern_02 fir_sapling_medium flower_gazania grass_bermuda_01 grass_medium_01 grass_medium_02 jacaranda_tree rock_moss_set_01 rock_moss_set_02 searsia_lucida
python baja.py gltf 2k root_cluster_01 single_root
python baja.py tex 2k aerial_grass_rock brown_mud_rocks_01 cliff_side forest_ground_04 rock_face_03 && python baja.py tex 1k wood_planks
# Lava001 y Lava004 (2K-JPG) se bajan de ambientCG y se descomprimen en taller/tex/
python nube1.py && python nube2.py                                            # recorta las nubes
python sierra.py 1100 && python cueva.py .08 && python suelo.py .07 && python monte.py .036   # esculpe
python r_sierra.py 2048 24 && python inf3.py 2048 28 && python r_suelo.py 3072 26 -20 20 && python r_monte.py 1152 48 && python cuerno.py 640 64   # ilumina
for f in gr_*.py; do python $f; done && python arma.py                        # da color y arma las láminas en taller/arte
```
