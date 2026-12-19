// ==========================================
// SHRI SAI CREATION - ADMIN DASHBOARD
// ==========================================

const C = window.SHOP || {};

const E = id => document.getElementById(id);

let db;
let rows = [];

const photoInput = E("saree-photo");
const photoPreview = E("photo-preview");
const saveButton = E("save-btn");

function say(message) {
  E("message").textContent = message;
}


// ==========================================
// INITIALIZE SUPABASE
// ==========================================

if (C.url && C.key && window.supabase) {

  db = window.supabase.createClient(
    C.url,
    C.key
  );

  checkAdmin();

} else {

  say(
    "Please configure Supabase URL and publishable key in config.js."
  );

}


// ==========================================
// ADMIN AUTHENTICATION
// ==========================================

async function checkAdmin() {

  const {
    data: { user },
    error: userError
  } = await db.auth.getUser();

  if (userError || !user) {

    E("login").hidden = false;
    E("dashboard").hidden = true;

    return;
  }

  const { data, error } = await db
    .from("admins")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !data) {

    say("This account is not approved as an administrator.");

    await db.auth.signOut();

    E("login").hidden = false;
    E("dashboard").hidden = true;

    return;
  }

  E("login").hidden = true;
  E("dashboard").hidden = false;

  await loadProducts();
}


// ==========================================
// LOGIN
// ==========================================

E("login-form").addEventListener(
  "submit",
  async function (event) {

    event.preventDefault();

    if (!db) return;

    say("Signing in...");

    const email = E("email").value;
    const password = E("password").value;

    const { error } = await db.auth.signInWithPassword({
      email,
      password
    });

    if (error) {

      say(error.message);
      return;
    }

    say("");

    await checkAdmin();
  }
);


// ==========================================
// LOGOUT
// ==========================================

E("logout").addEventListener(
  "click",
  async function () {

    await db.auth.signOut();

    say("Logged out successfully.");

    await checkAdmin();
  }
);


// ==========================================
// PHOTO PREVIEW FROM PHONE
// ==========================================

photoInput.addEventListener(
  "change",
  function () {

    const file = this.files[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {

      alert("Please choose JPG, PNG or WebP.");

      this.value = "";

      return;
    }

    if (file.size > 5 * 1024 * 1024) {

      alert("Photo must be smaller than 5 MB.");

      this.value = "";

      return;
    }

    const reader = new FileReader();

    reader.onload = function (event) {

      photoPreview.src = event.target.result;

      photoPreview.style.display = "block";
    };

    reader.readAsDataURL(file);
  }
);


// ==========================================
// UPLOAD PHOTO TO SUPABASE STORAGE
// ==========================================

async function uploadSareePhoto(file) {

  if (!file) return null;

  const allowedTypes = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp"
  };

  const extension = allowedTypes[file.type];

  if (!extension) {
    throw new Error("Unsupported image format.");
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Image exceeds 5 MB.");
  }

  const fileName =
    crypto.randomUUID() + "." + extension;

  const filePath =
    "products/" + fileName;

  const { error } = await db.storage
    .from("sarees")
    .upload(filePath, file, {
      contentType: file.type,
      upsert: false
    });

  if (error) {
    throw error;
  }

  const { data } = db.storage
    .from("sarees")
    .getPublicUrl(filePath);

  return {
    url: data.publicUrl,
    path: filePath
  };
}


// ==========================================
// LOAD PRODUCTS
// ==========================================

async function loadProducts() {

  const { data, error } = await db
    .from("products")
    .select("*")
    .order("display_order", {
      ascending: true
    })
    .order("created_at", {
      ascending: false
    });

  if (error) {

    say(error.message);
    return;
  }

  rows = data || [];

  renderProducts();
}


// ==========================================
// CREATE BUTTON
// ==========================================

function createButton(text, action, className = "") {

  const button = document.createElement("button");

  button.textContent = text;
  button.className = className;

  button.addEventListener("click", action);

  return button;
}


// ==========================================
// DISPLAY ADMIN PRODUCTS
// ==========================================

function renderProducts() {

  const container = E("items");

  container.replaceChildren();

  rows.forEach((product, index) => {

    const row = document.createElement("div");

    row.className = "product-row";

    const image = document.createElement("img");

    image.src = product.image_url || "";
    image.alt = product.name;

    const info = document.createElement("div");

    info.className = "product-info";

    const title = document.createElement("strong");

    title.textContent = product.name;

    const details = document.createElement("small");

    details.textContent =
      "₹" + product.price +
      " | " + product.category +
      " | " +
      (product.sold_out ? "SOLD OUT" : "Available") +
      (product.active ? "" : " | Hidden");

    info.append(title, details);

    const actions = document.createElement("div");

    actions.className = "actions";

    actions.append(

      createButton(
        "↑",
        () => moveProduct(index, -1),
        "secondary"
      ),

      createButton(
        "↓",
        () => moveProduct(index, 1),
        "secondary"
      ),

      createButton(
        "Edit",
        () => editProduct(product),
        "secondary"
      ),

      createButton(
        product.sold_out ? "Available" : "Sold Out",
        () => updateProduct(product.id, {
          sold_out: !product.sold_out
        }),
        "green"
      ),

      createButton(
        "Delete",
        () => deleteProduct(product),
        "danger"
      )

    );

    row.append(image, info, actions);

    container.append(row);
  });
}


// ==========================================
// UPDATE PRODUCT
// ==========================================

async function updateProduct(id, changes) {

  const { error } = await db
    .from("products")
    .update(changes)
    .eq("id", id);

  if (error) {

    say(error.message);
    return;
  }

  say("Product updated successfully.");

  await loadProducts();
}


// ==========================================
// DELETE PRODUCT
// ==========================================

async function deleteProduct(product) {

  const confirmed = confirm(
    "Permanently delete " + product.name + "?"
  );

  if (!confirmed) return;

  const { error } = await db
    .from("products")
    .delete()
    .eq("id", product.id);

  if (error) {

    say(error.message);
    return;
  }

  say("Saree deleted successfully.");

  await loadProducts();
}


// ==========================================
// ARRANGE PRODUCTS
// ==========================================

async function moveProduct(index, direction) {

  const newIndex = index + direction;

  if (
    newIndex < 0 ||
    newIndex >= rows.length
  ) {
    return;
  }

  const reordered = [...rows];

  [
    reordered[index],
    reordered[newIndex]
  ] = [
    reordered[newIndex],
    reordered[index]
  ];

  for (let i = 0; i < reordered.length; i++) {

    const { error } = await db
      .from("products")
      .update({
        display_order: i + 1
      })
      .eq("id", reordered[i].id);

    if (error) {

      say("Reordering failed: " + error.message);

      await loadProducts();

      return;
    }
  }

  say("Saree order updated.");

  await loadProducts();
}


// ==========================================
// EDIT PRODUCT
// ==========================================

const fields = [
  "name",
  "category",
  "price",
  "old_price",
  "color",
  "description",
  "badge"
];

function editProduct(product) {

  E("product-id").value = product.id;

  fields.forEach(field => {

    E(field).value = product[field] ?? "";

  });

  E("active").checked = product.active;
  E("sold_out").checked = product.sold_out;

  photoInput.value = "";

  if (product.image_url) {

    photoPreview.src = product.image_url;

    photoPreview.style.display = "block";

  } else {

    photoPreview.removeAttribute("src");
    photoPreview.style.display = "none";
  }

  E("form-title").textContent = "Edit Saree";

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}


// ==========================================
// RESET FORM
// ==========================================

function resetForm() {

  E("product-form").reset();

  E("product-id").value = "";

  photoInput.value = "";

  photoPreview.removeAttribute("src");

  photoPreview.style.display = "none";

  E("form-title").textContent = "Add New Saree";
}

E("reset").addEventListener(
  "click",
  resetForm
);


// ==========================================
// SAVE SAREE
// ==========================================

E("product-form").addEventListener(
  "submit",
  async function (event) {

    event.preventDefault();

    if (!db) return;

    saveButton.disabled = true;

    let uploadedPhoto = null;

    try {

      const product = {};

      fields.forEach(field => {

        product[field] = E(field).value.trim();

      });

      product.price = Number(product.price);

      product.old_price =
        Number(product.old_price) || 0;

      product.active = E("active").checked;

      product.sold_out = E("sold_out").checked;

      const productId = E("product-id").value;

      const selectedPhoto = photoInput.files[0];

      // Upload only when a new photo is selected.
      // Existing images remain unchanged otherwise.

      if (selectedPhoto) {

        say("Uploading saree photograph...");

        uploadedPhoto = await uploadSareePhoto(
          selectedPhoto
        );

        product.image_url = uploadedPhoto.url;
      }

      let result;

      if (productId) {

        result = await db
          .from("products")
          .update(product)
          .eq("id", productId);

      } else {

        result = await db
          .from("products")
          .insert({
            ...product,
            display_order: rows.length + 1
          });
      }

      if (result.error) {
        throw result.error;
      }

      say("Saree saved successfully!");

      resetForm();

      await loadProducts();

    } catch (error) {

      say("Error: " + error.message);

      // If the photo uploaded but the product save failed,
      // it may remain in Storage. Clean up unused images
      // periodically from the Supabase dashboard.

    } finally {

      saveButton.disabled = false;
    }
  }
);