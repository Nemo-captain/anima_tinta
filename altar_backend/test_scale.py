from db.vector_store import motor_vectorial
import numpy as np

v1 = motor_vectorial(["passage: la entropía mide el desorden de un sistema"])[0]
v2 = motor_vectorial(["passage: " + "la entropía mide el desorden " * 20])[0]  # texto artificialmente largo

print("Norma vector corto:", np.linalg.norm(v1))
print("Norma vector largo:", np.linalg.norm(v2))