import React, { useState, useRef, useEffect } from 'react';
import { FaUpload } from 'react-icons/fa';
import './FileUploadPage.css';
import Loader from "react-js-loader";
import { useNavigate, useLocation } from 'react-router-dom';
import apiServices, { API_URL } from '../../ApiServices/ApiServices';
import { IoMdInformationCircleOutline } from "react-icons/io";
import { Box } from '@mui/material';
import { LocalizationProvider, DatePicker } from '@mui/x-date-pickers';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import dayjs from 'dayjs';
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import CancelIcon from '@mui/icons-material/Cancel';

/** ---------- Main Component ---------- */
const FileUploadPage = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [declarationNumber, setDeclarationNumber] = useState('');
  const [declarationDate, setDeclarationDate] = useState(dayjs()); // dayjs object
  const [isFileUploadEnabled, setIsFileUploadEnabled] = useState(false);
  const [approvedFiles, setApprovedFiles] = useState([]);
  const [files, setFiles] = useState({
    declaration: null,
    invoice: null,
    packingList: null,
    awsBol: null,
    countryOfOrigin: null,
    deliveryOrder: null,
    other: [],
  });
  const [showSearchInfo, setShowSearchInfo] = useState(false);
  const [isGoButtonClicked, setIsGoButtonClicked] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [autoLoadTriggered, setAutoLoadTriggered] = useState(false);

  const infoWrapRef = useRef(null);
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (infoWrapRef.current && !infoWrapRef.current.contains(e.target)) {
        setShowSearchInfo(false);
      }
    };
    if (showSearchInfo) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showSearchInfo]);

  // Handle navigation from DocumentList with declaration number
  useEffect(() => {
    const loadDeclarationFromNav = async () => {
      if (location.state?.declarationNumber && location.state?.replaceMode && !autoLoadTriggered) {
        const declNumber = location.state.declarationNumber;
        setDeclarationNumber(declNumber);
        setAutoLoadTriggered(true);

        // Automatically trigger the Go button logic
        if (declNumber.length === 13) {
          try {
            setIsLoading(true);
            const response = await apiServices.checkdeclarationdoc(declNumber);

            if (response) {
              const updatedDocuments = {
                declaration_date: null,
                declaration: null,
                invoice: null,
                packingList: null,
                awsBol: null,
                countryOfOrigin: null,
                deliveryOrder: null,
                other: [],
              };

              const mappings = {
                declaration_date: "declaration_date",
                declaration: "declaration",
                invoice: "invoice",
                packinglist: "packingList",
                awsbol: "awsBol",
                countryoforigin: "countryOfOrigin",
                deliveryorder: "deliveryOrder",
                other: "other",
                others: "other",
              };

              Object.keys(response).forEach((key) => {
                const document = response[key];
                if (document?.document_type?.name) {
                  const docTypeName = (document.document_type.name || "").toLowerCase();
                  const mappedKey = mappings[docTypeName];

                  if (mappedKey) {
                    let fileName = "";
                    if (document.current_version?.file_path) {
                      fileName = document.current_version.file_path.split("/").pop();
                    } else if (document.file_name) {
                      fileName = document.file_name;
                    } else {
                      fileName = document.document_type?.name || "Unknown File";
                    }

                    const status = document.status;
                    // ⭐ IMPORTANT: Backend delete endpoint needs version_id, not document_id
                    const versionId = document.current_version?.id || document.id;

                    // Only show non-rejected files as "already uploaded"
                    if (status !== "Rejected") {
                      const fileData = {
                        fileName,
                        alreadyUploaded: true,
                        status,
                        versionId,
                      };

                      if (mappedKey === "other") {
                        updatedDocuments.other.push(fileData);
                      } else {
                        updatedDocuments[mappedKey] = fileData;
                      }

                      if (status === "approved") {
                        setApprovedFiles((prev) => [...prev, fileName]);
                      }
                    } else {
                      // Store rejected document version IDs for deletion
                      if (mappedKey === "other") {
                        updatedDocuments.other.push({
                          rejectedVersionId: versionId,  // ⭐ Changed to versionId
                          fileName,
                          status: "Rejected",
                          isRejectedPlaceholder: true
                        });
                      } else {
                        updatedDocuments[mappedKey] = {
                          rejectedVersionId: versionId,  // ⭐ Changed to versionId
                          fileName,
                          status: "Rejected",
                          isRejectedPlaceholder: true
                        };
                      }
                    }
                  }
                }
              });

              setFiles(updatedDocuments);
              setIsFileUploadEnabled(true);
              setIsGoButtonClicked(true);
              setDeclarationDate(dayjs());
            }
          } catch (error) {
            console.error("Error:", error);
            alert("Error loading declaration. Please try again.");
          } finally {
            setIsLoading(false);
          }
        }
      }
    };

    loadDeclarationFromNav();
  }, [location.state, autoLoadTriggered]);

  const handleGoClick = async () => {
    if (declarationNumber.length === 13) {
      try {
        setIsLoading(true);
        const response = await apiServices.checkdeclarationdoc(declarationNumber);
        console.log("Response:", response);

        if (response && Array.isArray(response)) {
          // ✅ Create structured document object
          const updatedDocuments = {
            declaration_date: null,
            declaration: null,
            invoice: null,
            packingList: null,
            awsBol: null,
            countryOfOrigin: null,
            deliveryOrder: null,
            other: [],
          };

          // ✅ Define mappings for known types (including “Others”)
          const mappings = {
            declaration_date: "declaration_date",
            declaration: "declaration",
            invoice: "invoice",
            packinglist: "packingList",
            awsbol: "awsBol",
            countryoforigin: "countryOfOrigin",
            deliveryorder: "deliveryOrder",
            other: "other",
            others: "other", // ✅ handle plural “Others”
          };

          // ✅ Iterate through each document received from backend (response is an array)
          response.forEach((document) => {
            if (document?.document_type?.name) {
              const docTypeName = (document.document_type.name || "").toLowerCase();
              const mappedKey = mappings[docTypeName];

              if (mappedKey) {
                // ✅ Extract file name safely from multiple sources
                let fileName = "";

                // 1️⃣ Try from current version file path
                if (document.current_version?.file_path) {
                  fileName = document.current_version.file_path.split("/").pop();
                }
                // 2️⃣ Else try from document.file_name (if backend gives it)
                else if (document.file_name) {
                  fileName = document.file_name;
                }
                // 3️⃣ Else fallback to document type name
                else {
                  fileName = document.document_type?.name || "Unknown File";
                }

                const status = document.status;
                // ⭐ IMPORTANT: Backend delete endpoint needs version_id, not document_id
                const versionId = document.current_version?.id || document.id;

                // ✅ Only show non-rejected files as "already uploaded"
                // For rejected files, store their version IDs for deletion when user uploads replacement
                if (status !== "Rejected") {
                  const fileData = {
                    fileName,
                    alreadyUploaded: true,
                    status,
                    versionId,
                  };

                  // ✅ Push into correct array or assign single file
                  if (mappedKey === "other") {
                    updatedDocuments.other.push(fileData);
                  } else {
                    updatedDocuments[mappedKey] = fileData;
                  }

                  // ✅ Track approved files
                  if (status === "approved") {
                    setApprovedFiles((prev) => [...prev, fileName]);
                  }
                } else {
                  // Store rejected document version IDs for deletion when user uploads replacement
                  if (mappedKey === "other") {
                    // For "other" category, we'll track rejected docs separately
                    updatedDocuments.other.push({
                      rejectedVersionId: versionId,  // ⭐ Changed to versionId
                      fileName,
                      status: "Rejected",
                      isRejectedPlaceholder: true
                    });
                  } else {
                    // For single file categories, store the rejected version ID
                    updatedDocuments[mappedKey] = {
                      rejectedVersionId: versionId,  // ⭐ Changed to versionId
                      fileName,
                      status: "Rejected",
                      isRejectedPlaceholder: true
                    };
                  }
                }
              }
            }
          });

          // ✅ Finally update states
          setFiles(updatedDocuments);
          setIsFileUploadEnabled(true);
          setIsGoButtonClicked(true);
          setDeclarationDate(dayjs());
        } else {
          throw new Error("Invalid response structure");
        }
      } catch (error) {
        console.error("Error:", error);
        alert("Error validating declaration number. Please try again.");
      } finally {
        setIsLoading(false);
      }
    } else {
      alert("Declaration number must be 13 digits long.");
    }
  };


  const handleFileChange = (e, type, index = null) => {
    const selectedFiles = Array.from(e.target.files);
    // Allowed file types
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/svg+xml'];
    // ✅ Validate all files before updating state
    for (const file of selectedFiles) {
      if (!allowedTypes.includes(file.type)) {
        alert("Only PDF, JPEG, PNG, and SVG files are allowed.");
        e.target.value = null; // Clear input
        return; // Stop here
      }
      if (file.size > 5 * 1024 * 1024) {
        alert("File size should not exceed 5MB.");
        e.target.value = null; // Clear input
        return; // Stop here
      }
    }
    // ✅ Only proceed if all files are valid
    if (type === "other") {
      // If an index is provided, it means we are replacing a specific file.
      if (index !== null) {
        setFiles((prev) => {
          const updatedOthers = [...prev.other];
          const existingFile = updatedOthers[index];

          // Create replacement file object
          const replacementFile = {
            fileObject: selectedFiles[0],
            name: selectedFiles[0].name,
            alreadyUploaded: false,
          };

          // If replacing a rejected file, mark it for deletion
          if (existingFile?.isRejectedPlaceholder && existingFile?.rejectedVersionId) {
            replacementFile.deleteVersionId = existingFile.rejectedVersionId;  // ⭐ Changed to versionId
          }

          updatedOthers[index] = replacementFile;
          return { ...prev, other: updatedOthers };
        });
      } else {
        // This is the existing logic for adding new files.
        setFiles((prev) => {
          const existingCount = prev.other.length;
          const remainingSlots = 10 - existingCount;

          if (remainingSlots <= 0) {
            alert("You can upload a maximum of 10 files under 'Others'.");
            e.target.value = null;
            return prev;
          }

          const filesToAdd = selectedFiles.slice(0, remainingSlots).map((f) => ({
            fileObject: f,
            name: f.name,
            alreadyUploaded: false,
          }));

          if (selectedFiles.length > remainingSlots) {
            alert(`You can only add ${remainingSlots} more file(s). Extra files were ignored.`);
          }

          return {
            ...prev,
            other: [...prev.other, ...filesToAdd],
          };
        });
      }
    } else {
      setFiles((prev) => {
        const existingFile = prev[type];
        // If replacing a rejected file, mark it for deletion
        if (existingFile?.isRejectedPlaceholder && existingFile?.rejectedVersionId) {
          const fileWithMetadata = selectedFiles[0];
          fileWithMetadata.deleteVersionId = existingFile.rejectedVersionId; // ⭐ Mark version for deletion
          return {
            ...prev,
            [type]: fileWithMetadata,
          };
        }
        return {
          ...prev,
          [type]: selectedFiles[0],
        };
      });
    }

    e.target.value = null; // reset file input
  };

  const handleFileDelete = (type, index = null) => {
    if (type === "other" && index !== null) {
      setFiles((prev) => {
        const updatedOthers = [...prev.other];
        updatedOthers.splice(index, 1);
        return { ...prev, other: updatedOthers };
      });
    } else {
      setFiles((prev) => ({ ...prev, [type]: null }));
    }
  };


  const handleSubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('declaration_Number', declarationNumber);
    formData.append('declaration_date', declarationDate.format('YYYY-MM-DD'));

    let newFilesToUpload = false;
    const replacements = []; // Track files that need to be reuploaded

    Object.keys(files).forEach((key) => {
      if (key === 'declaration_date') return;

      if (key === "other" && files.other.length > 0) {
        files.other.forEach((file) => {
          const actualFile = file.fileObject || file;
          if (actualFile instanceof File && !file.alreadyUploaded) {
            // Check if this file is replacing a rejected document
            if (file.deleteVersionId) {
              replacements.push({
                versionId: file.deleteVersionId,
                file: actualFile,
                key: "Others"
              });
            } else {
              formData.append("Others", actualFile);
              newFilesToUpload = true;
            }
          }
        });
      } else if (files[key]) {
        if (files[key] instanceof File) {
          // Check if this file is replacing a rejected document
          if (files[key].deleteVersionId) {
            replacements.push({
              versionId: files[key].deleteVersionId,
              file: files[key],
              key: key
            });
          } else {
            formData.append(key, files[key]);
            newFilesToUpload = true;
          }
        }
      }
    });

    if (!newFilesToUpload && replacements.length === 0) {
      alert('No new files to upload.');
      return;
    }

    try {
      setIsLoading(true);

      // Step 1: Handle replacements using reupload endpoint
      if (replacements.length > 0) {
        console.log('Reuploading documents:', replacements);

        for (const replacement of replacements) {
          try {
            const replaceFormData = new FormData();
            replaceFormData.append('file', replacement.file);
            replaceFormData.append('declaration_Number', declarationNumber);
            replaceFormData.append('declaration_date', declarationDate.format('YYYY-MM-DD'));

            console.log(`📤 Reuploading version: ${replacement.versionId}`);
            await apiServices.reuploadDocument(replacement.versionId, replaceFormData);
            console.log(`✅ Successfully reuploaded document version: ${replacement.versionId}`);
          } catch (reuploadError) {
            console.error(`❌ Error reuploading version ${replacement.versionId}:`, reuploadError);
            throw reuploadError; // Stop if reupload fails
          }
        }
      }

      // Step 2: Upload new files (non-replacements)
      if (newFilesToUpload) {
        console.log('Uploading new files...');
        await apiServices.uploadDocument(formData);
        console.log('Successfully uploaded new files');
      }

      alert('Files submitted successfully!');
      navigate('/documentlist');
    } catch (error) {
      console.error('Error:', error);
      const errorMsg = error.response?.data?.message || error.message || 'Failed to submit files';
      alert(`Failed to submit files: ${errorMsg}`);
    } finally {
      setIsLoading(false);
    }
  };
  return (
    <div className="file-upload-page-outer">
      <div className="file-upload-page">
        <h1 className="page-title">Document upload</h1>
        <form onSubmit={handleSubmit} className="upload-form">
          <div className="declaration-section" style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 8 }}>
            <label htmlFor="declarationNumber" className="declaration-label">Declaration Number</label>
            <input
              type="text"
              id="declarationNumber"
              className="declaration-input"
              value={declarationNumber}
              onChange={(e) => {
                const value = e.target.value.replace(/\D/g, '');
                setDeclarationNumber(value);
              }}
              maxLength={13}
              placeholder="Enter Declaration Number"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault(); // avoid form submit/reload
                  handleGoClick();    // trigger Go button action
                }
              }}
            />
            <button
              type="button"
              className="go-button"
              onClick={handleGoClick}
              disabled={declarationNumber.length !== 13}
            >
              Go
            </button>

            {/* Info Icon */}
            <div style={{ position: "relative" }} ref={infoWrapRef}>
              <IoMdInformationCircleOutline
                size={22}
                style={{
                  cursor: isGoButtonClicked ? "pointer" : "not-allowed",
                  color: isGoButtonClicked ? "#2563eb" : "#9ca3af"
                }}
                onClick={() => {
                  if (isGoButtonClicked) setShowSearchInfo((prev) => !prev);
                }}
              />
              {showSearchInfo && (
                <div
                  style={{
                    position: "absolute",
                    top: "30px",
                    left: "0",
                    background: "#fff",
                    border: "1px solid #ccc",
                    borderRadius: "6px",
                    padding: "10px 12px",
                    width: "220px",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
                    fontSize: "14px",
                    lineHeight: "1.5",
                    zIndex: 100,
                  }}
                >
                  <div style={{ marginBottom: "6px" }}>
                    <strong>Accepted formats:</strong><br />
                    PDF, JPEG, PNG, SVG.
                  </div>
                  <div
                    style={{
                      borderTop: "1px solid #eee",
                      marginTop: "8px",
                      paddingTop: "6px",
                      color: "#333",
                    }}
                  >
                    <strong style={{ display: "block", marginBottom: "2px" }}>Note:</strong>
                    You can upload a maximum of <strong>10 files</strong> under the
                    <em> “Others”</em> category.
                  </div>
                </div>
              )}
            </div>
          </div>

          {isFileUploadEnabled && (
            <div className="file-upload-section">
              <div className="file-upload-item">
                <label className="file-upload-label">Declaration Date</label>
                <Box mt={1} sx={{ width: 180 }}> {/* Adjust width as needed */}
                  <LocalizationProvider dateAdapter={AdapterDayjs}>
                    <DatePicker
                      value={declarationDate}
                      onChange={(newValue) => {
                        setDeclarationDate(newValue);
                      }}
                      format="DD/MM/YYYY"
                      disableFuture   // ⬅️ instead of disableFuture
                      slotProps={{
                        textField: { variant: 'outlined', size: 'small', fullWidth: true },
                      }}
                      slots={{
                        openPickerIcon: CalendarTodayIcon, // <-- Use CalendarTodayIcon here
                      }}
                      showToolbar
                    />


                  </LocalizationProvider>
                </Box>

              </div>


              {[
                { key: 'declaration', label: 'Declaration' },
                { key: 'invoice', label: 'Invoice' },
                { key: 'packingList', label: 'Packing List' },
                { key: 'awsBol', label: 'AWS/BOL' },
                { key: 'countryOfOrigin', label: 'Country Of Origin' },
                { key: 'deliveryOrder', label: 'Delivery Order' },
                { key: 'other', label: 'Others' },
              ].map((item) =>
                item.key === "other" ? (
                  <div className="file-upload-item" key="other">
                    <label className="file-upload-label">Others</label>
                    {/* CHANGE 1: Align all children (list and button) to the right */}
                    <div className="file-actions" style={{ display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'flex-end' }}>

                      {/* CHANGE 2: Align all list items to the right */}
                      {files.other.length > 0 && (
                        <ul className="file-list" style={{ display: 'flex', flexDirection: 'column', gap: '5px', padding: 0, alignItems: 'flex-end' }}>
                          {files.other.map((f, idx) => (
                            <li
                              key={idx}
                              className="file-list-item"
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                padding: 4,
                              }}
                            >
                              <span className="file-name">{f.fileName || f.name}</span>
                              {f.isRejectedPlaceholder ? (
                                <>
                                  <span className="rejected-message" style={{ color: 'red', margin: '0 10px' }}>File Rejected - Click to replace</span>
                                  <label className="upload-icon" style={{ marginLeft: 'auto' }}>
                                    <CloudUploadIcon
                                      sx={{ color: '#1976d2', fontSize: '20px', '&:hover': { color: '#1565c0' } }}
                                    />
                                    <input
                                      type="file"
                                      accept=".pdf,.jpeg,.jpg,.png,.svg"
                                      className="hidden-input"
                                      onChange={(e) => handleFileChange(e, "other", idx)}
                                    />
                                  </label>
                                </>
                              ) : f.alreadyUploaded ? (
                                <span className="already-uploaded-message">File already uploaded</span>
                              ) : (
                                <button
                                  type="button"
                                  className="delete-icon"
                                  onClick={() => handleFileDelete("other", idx)}
                                >
                                  <CancelIcon fontSize="small" sx={{ color: '#d32f2f', cursor: 'pointer' }} />
                                </button>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}

                      {/* CHANGE 4: Remove the wrapper <div> to align the button */}
                      {/* Hide upload icon if 10 or more files already uploaded */}
                      {files.other.length < 10 && (
                        <label className="upload-icon">
                          <CloudUploadIcon
                            sx={{
                              color: '#1976d2',
                              fontSize: '20px',
                              '&:hover': {
                                color: '#1565c0'
                              }
                            }}
                          />
                          <input
                            type="file"
                            accept=".pdf,.jpeg,.jpg,.png,.svg"
                            className="hidden-input"
                            multiple
                            onChange={(e) => handleFileChange(e, "other")}
                          />
                        </label>
                      )}

                    </div>
                  </div>

                ) : (
                  <div className="file-upload-item" key={item.key}>
                    <label className="file-upload-label">{item.label}</label>
                    <div className="file-actions">
                      {!files[item.key] ? (
                        <label className="upload-icon">
                          <CloudUploadIcon
                            sx={{
                              color: '#1976d2',
                              fontSize: '20px',
                              '&:hover': {
                                color: '#1565c0'
                              }
                            }}
                          />
                          <input
                            type="file"
                            accept=".pdf,.jpeg,.jpg,.png,.svg"
                            className="hidden-input"
                            onChange={(e) => handleFileChange(e, item.key)}
                          />
                        </label>
                      ) : files[item.key]?.isRejectedPlaceholder ? (
                        // Show rejected file with replace option
                        <>
                          <span className="file-name" style={{ alignContent: 'left', marginLeft: '250px' }}>{files[item.key].fileName}</span>
                          <span className="rejected-message" style={{ color: 'red', margin: '0 10px' }}>File Rejected - Click to replace</span>
                          <label className="upload-icon" style={{ marginLeft: 'auto' }}>
                            <CloudUploadIcon
                              sx={{ color: '#1976d2', fontSize: '20px', '&:hover': { color: '#1565c0' } }}
                            />
                            <input
                              type="file"
                              accept=".pdf,.jpeg,.jpg,.png,.svg"
                              className="hidden-input"
                              onChange={(e) => handleFileChange(e, item.key)}
                            />
                          </label>
                        </>
                      ) : files[item.key]?.alreadyUploaded ? (
                        // Show already uploaded file
                        <>
                          <span className="file-name">{files[item.key].fileName}</span>
                          <span className="already-uploaded-message">File already uploaded</span>
                        </>
                      ) : (
                        <>
                          <span className="file-name">{files[item.key].name}</span>
                          <button
                            type="button"
                            className="delete-icon"
                            onClick={() => handleFileDelete(item.key)}
                          >

                            <CancelIcon fontSize="small" sx={{ color: '#d32f2f', cursor: 'pointer' }} />

                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )
              )}

              <button type="submit" className="submit-button">Submit</button>
            </div>
          )}
        </form>
      </div>

      {approvedFiles.length > 0 && (
        <div className="approved-files-section">
          <h3>Approved Files:</h3>
          <ul>{approvedFiles.map((file, idx) => (<li key={idx}>{file}</li>))}</ul>
        </div>
      )}

      {isLoading && (
        <div className="loading-popup">
          <div className="loading-popup-content">
            <Loader type="box-up" bgColor={'#000b58'} color={'#000b58'} size={100} />
            <p>Loading...</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default FileUploadPage;