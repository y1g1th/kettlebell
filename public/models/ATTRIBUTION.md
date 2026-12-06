# 3D Anatomy Model Attribution

This application uses real CT-derived 3D human skeletal and muscular anatomical meshes from **BodyParts3D**, © The Database Center for Life Science (DBCLS), licensed under **CC Attribution-Share Alike 2.1 Japan**.

- **Original Dataset**: [BodyParts3D](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html), release 3.0 (20110915), polygon reduction 95%.
- **STL Mirror**: [Kevin-Mattheus-Moerman/BodyParts3D](https://github.com/Kevin-Mattheus-Moerman/BodyParts3D) (commit `f0eeb6e`).
- **Web GLB Curations**:
  - **177 Muscles & Tendons (`muscles.glb`)**: [organui/muscles-3d](https://github.com/organui/muscles-3d)
  - **242 Bones, Cartilages & Discs (`skeleton.glb`)**: [organui/skeleton-3d](https://github.com/organui/skeleton-3d)
- **Model License**: [CC BY-SA 2.1 Japan](https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en).
- **Citation**: Mitsuhashi et al., "BodyParts3D: 3D structure database for anatomical concepts", *Nucleic Acids Research* 37 (2009), D782–D785. DOI: 10.1093/nar/gkn613.

Both `muscles.glb` and `skeleton.glb` are mathematically co-registered in Three.js studio coordinates (1.76 m Y-up standing stature, soles at y = 0.000 m) without sculpting or deforming the underlying BodyParts3D geometry.
