// Importações das funções do Firebase SDK (v12)
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-app.js";
import { 
  getFirestore, 
  collection, 
  addDoc, 
  onSnapshot, 
  deleteDoc, 
  doc, 
  query, 
  orderBy, 
  serverTimestamp 
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";

// Configuração do Firebase
const firebaseConfig = {
  apiKey: "AIzaSyDNZDeyNZ-i25YB1LO4qxPqvYnwqlBnmWA",
  authDomain: "projeto-disney.firebaseapp.com",
  projectId: "projeto-disney",
  storageBucket: "projeto-disney.firebasestorage.app",
  messagingSenderId: "691508553703",
  appId: "1:691508553703:web:8745108e6fff8180f83f42"
};

// Inicialização do Firebase e do Firestore
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const favCollection = collection(db, "favoritos_disney");

// Mapeamento dos elementos da DOM
const searchInput = document.getElementById("search-input");
const userNameInput = document.getElementById("user-name");
const btnSearch = document.getElementById("btn-search");
const statusText = document.getElementById("status-text");

const cardResult = document.getElementById("card-result");
const charImg = document.getElementById("char-img");
const charName = document.getElementById("char-name");
const charFilms = document.getElementById("char-films");
const btnFavorite = document.getElementById("btn-favorite");

const gridFavorites = document.getElementById("grid-favorites");

// Armazena temporariamente os dados do personagem buscado
let currentCharacter = null;

// --- 1. Busca na API da Disney ---
async function searchCharacter() {
  const queryName = searchInput.value.trim();
  if (!queryName) {
    statusText.textContent = "Por favor, digite o nome de um personagem.";
    return;
  }

  statusText.textContent = "Buscando...";
  cardResult.classList.remove("visible");

  try {
    const response = await fetch(`https://api.disneyapi.dev/character?name=${encodeURIComponent(queryName)}`);
    const data = await response.json();

    let character = null;
    if (Array.isArray(data.data) && data.data.length > 0) {
      character = data.data[0];
    } else if (data.data && !Array.isArray(data.data)) {
      character = data.data;
    }

    if (character) {
      currentCharacter = {
        name: character.name,
        imageUrl: character.imageUrl || "https://via.placeholder.com/150?text=Sem+Foto",
        films: character.films || []
      };

      // Atualiza os dados no card principal
      charName.textContent = currentCharacter.name;
      charImg.src = currentCharacter.imageUrl;
      charFilms.innerHTML = "";

      if (currentCharacter.films.length > 0) {
        currentCharacter.films.forEach(film => {
          const li = document.createElement("li");
          li.textContent = film;
          charFilms.appendChild(li);
        });
      } else {
        charFilms.innerHTML = "<li>Nenhum filme registrado</li>";
      }

      cardResult.classList.add("visible");
      statusText.textContent = "";
    } else {
      statusText.textContent = "Personagem não encontrado. Tente em inglês!";
    }
  } catch (error) {
    console.error("Erro ao buscar personagem:", error);
    statusText.textContent = "Ocorreu um erro ao buscar os dados na API.";
  }
}

btnSearch.addEventListener("click", searchCharacter);

// --- 2. Adicionar aos Favoritos no Firestore (addDoc) ---
btnFavorite.addEventListener("click", async () => {
  if (!currentCharacter) return;

  const userName = userNameInput.value.trim() || "Anônimo";

  try {
    await addDoc(favCollection, {
      name: currentCharacter.name,
      imageUrl: currentCharacter.imageUrl,
      savedBy: userName,
      createdAt: serverTimestamp()
    });
    
    statusText.textContent = `✨ ${currentCharacter.name} foi adicionado aos favoritos!`;
    setTimeout(() => { statusText.textContent = ""; }, 3000);
  } catch (error) {
    console.error("Erro ao salvar no Firestore:", error);
    alert("Erro ao salvar o favorito no banco de dados.");
  }
});

// --- 3. Sincronização em Tempo Real (onSnapshot) & Ordenação (orderBy) ---
const q = query(favCollection, orderBy("createdAt", "desc"));

onSnapshot(q, (snapshot) => {
  gridFavorites.innerHTML = ""; // Limpa o painel antes de renderizar os itens atualizados

  snapshot.forEach((docSnap) => {
    const item = docSnap.data();
    const docId = docSnap.id;

    const favCard = document.createElement("div");
    favCard.className = "fav-card";

    favCard.innerHTML = `
      <img src="${item.imageUrl}" alt="${item.name}">
      <h4>${item.name}</h4>
      <small>Por: ${item.savedBy || 'Anônimo'}</small>
      <button class="btn-remove" data-id="${docId}">Remover</button>
    `;

    gridFavorites.appendChild(favCard);
  });

  // --- 4. Remoção de Item em Tempo Real (deleteDoc) ---
  document.querySelectorAll(".btn-remove").forEach(button => {
    button.addEventListener("click", async (e) => {
      const id = e.target.getAttribute("data-id");
      try {
        await deleteDoc(doc(db, "favoritos_disney", id));
      } catch (err) {
        console.error("Erro ao deletar documento:", err);
      }
    });
  });
});