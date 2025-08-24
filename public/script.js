const fileInput = document.getElementById("fileInput");
const uploadForm = document.getElementById("uploadForm");
const fileList = document.getElementById("fileList");
const uploadBtn = document.getElementById("uploadBtn");
const results = document.getElementById("results");

document.addEventListener("DOMContentLoaded", function () {
  let selectedFiles = [];

  // Handle file selection
  fileInput.addEventListener("change", function (e) {
    console.log(results.classList.contains("hidden"));
    if (!results.classList.contains("hidden")) {
      results.classList.add("hidden");
    }
    selectedFiles = Array.from(e.target.files);
    displaySelectedFiles(selectedFiles);
    uploadBtn.disabled = selectedFiles.length === 0;
  });

  // Handle form submission
  uploadForm.addEventListener("submit", function (e) {
    e.preventDefault();
    if (selectedFiles.length > 0) {
      uploadFiles(selectedFiles);
    }
  });

  // Display selected files
  function displaySelectedFiles(files) {
    fileList.innerHTML = "";

    files.forEach((file, index) => {
      const fileItem = document.createElement("div");
      fileItem.className =
        "flex items-center justify-between bg-white border border-gray-200 rounded-lg shadow-sm p-3 mb-2";

      fileItem.innerHTML = `
            <div class="flex flex-col">
                <span class="file-name font-medium text-gray-800">${file.name}</span>
            </div>
            <button 
                type="button" 
                class="remove-file text-red-500 hover:text-red-700 font-bold text-lg px-3" 
                onclick="removeFile(${index})">
                ×
            </button>
        `;
      fileList.appendChild(fileItem);
    });
  }

  // Remove individual file
  window.removeFile = function (index) {
    selectedFiles.splice(index, 1);
    displaySelectedFiles(selectedFiles);
    uploadBtn.disabled = selectedFiles.length === 0;

    // Update file input
    const dt = new DataTransfer();
    selectedFiles.forEach((file) => dt.items.add(file));
    fileInput.files = dt.files;
  };
});

function uploadFiles(files) {
  const formData = new FormData();

  // Add each file to FormData
  files.forEach((file, index) => {
    formData.append("files", file);
    formData.append(
      `fileInfo_${index}`,
      JSON.stringify({
        originalName: file.name,
        size: file.size,
        type: file.type,
      })
    );
  });

  sendUploadRequest(formData);
}

async function sendUploadRequest(formData) {
  try {
    const response = await fetch("/upload", {
      method: "POST",
      body: formData,
    });

    if (response.ok) {
      const result = await response.json();
      handleUploadSuccess(result);
    } else {
      handleUploadError(`Upload failed with status: ${response.message}`);
    }
  } catch (err) {
    handleUploadError(`Network error: ${err.message}`);
  }
}

function handleUploadSuccess(response) {
  console.log("Upload response:", response);
  results.classList.remove("hidden");
  const successfulList = response.successful
    .map(
      (file) => `
        <li class="text-green-700">
            ${file.originalName || file.filename} - ${file.status}
        </li>
    `
    )
    .join("");

  const failedList = response.failed
    .map(
      (file) => `
        <li class="text-red-700">
            ${file.originalName || file.filename} - ${file.status}
        </li>
    `
    )
    .join("");

  results.innerHTML = `
        <div class="bg-green-50 border border-green-200 rounded-lg p-4 shadow-sm">
            <h3 class="text-lg font-semibold text-green-700 mb-2">Upload Results</h3>
            <p class="mb-2">${response.message}</p>
            <ul class="list-disc list-inside">
                ${successfulList}
                ${failedList}
            </ul>
        </div>
    `;

  // Reset form
  selectedFiles = [];
  fileList.innerHTML = "";
  uploadBtn.disabled = true;
  fileInput.value = "";
}

function handleUploadError(error) {
  results.classList.remove("hidden");
  results.innerHTML = `
        <div class="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 shadow-sm">
            <p class="font-semibold">Error:</p>
            <p class="mt-1 text-sm">${error}</p>
        </div>
    `;
}
