
import React, { useState, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import "./Profile.css";
import avatar from "../../assets/images/candidate-profile.png";
import Cropper from "react-cropper";
import "cropperjs/dist/cropper.css";
import authService from "../../ApiServices/ApiServices";
import Loader from "react-js-loader";
import { Pencil } from "lucide-react";
import { API_URL2 } from "../../ApiServices/ApiServices";
import ArrowBackIosNewSharpIcon from "@mui/icons-material/ArrowBackIosNewSharp";
import { Button } from "@mui/material";

// Centralized User Data Manager
class UserDataManager {
  static STORAGE_KEY = 'userProfileData_v2';
  static UPDATE_EVENT = 'userProfileUpdatedV2';

  static saveUserData(data) {
    const userData = {
      ...data,
      lastUpdated: Date.now(),
      version: '2.0'
    };

    // Save to centralized storage
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(userData));

    // Also save individual items for backward compatibility
    if (data.fullName) localStorage.setItem("name", data.fullName);
    if (data.firstName) localStorage.setItem("firstName", data.firstName);
    if (data.lastName) localStorage.setItem("lastName", data.lastName);
    if (data.email) localStorage.setItem("email", data.email);
    if (data.role) localStorage.setItem("role", data.role);
    if (data.companyName) localStorage.setItem("company_name", data.companyName);

    // Dispatch comprehensive event
    window.dispatchEvent(new CustomEvent(this.UPDATE_EVENT, {
      detail: userData
    }));

    // Dispatch legacy events for backward compatibility
    window.dispatchEvent(new CustomEvent('userProfileUpdated', {
      detail: userData
    }));
    window.dispatchEvent(new Event('userDataUpdated'));
    window.dispatchEvent(new Event('storage'));

    console.log("✅ User data saved:", userData);
    return userData;
  }

  static getUserData() {
    const stored = localStorage.getItem(this.STORAGE_KEY);
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch {
        return this.getLegacyUserData();
      }
    }
    return this.getLegacyUserData();
  }

  static getLegacyUserData() {
    return {
      fullName: localStorage.getItem("name") || "",
      firstName: localStorage.getItem("firstName") || "",
      lastName: localStorage.getItem("lastName") || "",
      email: localStorage.getItem("email") || "",
      role: localStorage.getItem("role") || "",
      companyName: localStorage.getItem("company_name") || "",
      mobile: localStorage.getItem("mobile") || "",
      countryCode: localStorage.getItem("countryCode") || "",
      lastUpdated: 0
    };
  }

  static subscribe(callback) {
    const handler = (event) => {
      if (event.type === this.UPDATE_EVENT) {
        callback(event.detail);
      } else if (event.type === 'storage') {
        if (event.key === this.STORAGE_KEY ||
          event.key === 'name' ||
          event.key === 'firstName' ||
          event.key === 'lastName' ||
          event.key === 'email') {
          callback(this.getUserData());
        }
      }
    };

    window.addEventListener(this.UPDATE_EVENT, handler);
    window.addEventListener('storage', handler);

    return () => {
      window.removeEventListener(this.UPDATE_EVENT, handler);
      window.removeEventListener('storage', handler);
    };
  }

  static clearCache() {
    localStorage.removeItem(this.STORAGE_KEY);
    console.log("🧹 User data cache cleared");
  }
}

function ProfileCard() {
  const [isLoading, setIsLoading] = useState(false);
  const [loadingPercentage, setLoadingPercentage] = useState(0);
  const [cropperVisible, setCropperVisible] = useState(false);

  // Display states (saved values)
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [roleFetched, setRole] = useState("");
  const [mail, setMail] = useState("");
  const [mobile, setMobile] = useState("");
  const [countryCode, setCountryCode] = useState("");
  const [organization, setOrganization] = useState("");

  const { state } = useLocation();
  // Get name and image passed from Header.js
  const profileImageFromHeader = state?.profileImage || null;
  const nameFromHeader = state?.name || "";

  // Fixed light blue color for initials background
  const iconColor = "#7EC8E3"; // Light blue color matching header

  const [profileImage, setProfileImage] = useState(profileImageFromHeader || localStorage.getItem("profileImage") || avatar);
  const [imageToCrop, setImageToCrop] = useState(null);

  const cropperRef = useRef();
  const fileInputRef = useRef();

  // Edit states (temporary)
  const [editFirstName, setEditFirstName] = useState("");
  const [editLastName, setEditLastName] = useState("");
  const [editRole, setEditRole] = useState("");
  const [editMail, setEditMail] = useState("");
  const [editMobile, setEditMobile] = useState("");
  const [editCountryCode, setEditCountryCode] = useState("");

  // Toggle edit card
  const [showEditCard, setShowEditCard] = useState(false);

  const countryOptions = [
    { code: "", name: "Select Code", mobileLength: 0 },
    { code: "91", name: "India", mobileLength: 10 },
    { code: "971", name: "UAE", mobileLength: 9 },
    { code: "1", name: "USA", mobileLength: 10 },
  ];

  // Get initials from full name
  const getInitials = (fullName) => {
    if (!fullName || !fullName.trim()) return "U";
    return fullName
      .trim()
      .split(/\s+/)            // Splits by any whitespace/multiple spaces
      .map(part => part[0])    // Takes first letter of every part
      .join("")                // Joins them: G, T, R -> GTR
      .toUpperCase();          // Ensures uppercase
  };

  const updateLoadingState = async (percentage, delay = 0) => {
    setLoadingPercentage(percentage);
    if (delay > 0) {
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  };

  // Helper function to reset user data
  const resetUserData = () => {
    console.log("🧹 Resetting user data...");

    const itemsToRemove = [
      "name",
      "firstName",
      "lastName",
      "email",
      "role",
      "company_name",
      "mobile",
      "countryCode"
    ];

    itemsToRemove.forEach(item => {
      localStorage.removeItem(item);
    });

    UserDataManager.clearCache();

    console.log("✅ User data reset complete");
  };

  const handleSaveCroppedImage = async () => {
    if (cropperRef.current && cropperRef.current.cropper) {
      const canvas = cropperRef.current.cropper.getCroppedCanvas({ width: 300, height: 300 });
      if (!canvas) return alert("Failed to crop image.");

      canvas.toBlob(async (blob) => {
        if (!blob) return alert("Failed to crop image.");

        const formData = new FormData();
        formData.append("image", blob, "profile.png");

        try {
          setIsLoading(true);
          await updateLoadingState(20);

          const response = await authService.profile(formData);

          if (response && (response.profile_image?.image || response.organization_image?.image)) {
            const url = response.profile_image?.image || response.organization_image?.image;
            const fullImageUrl = `${API_URL2.replace(/\/$/, "")}${url}`;

            setProfileImage(fullImageUrl);
            localStorage.setItem("profileImage", fullImageUrl);

            // Dispatch event so other components update
            window.dispatchEvent(new Event("profileImageUpdated"));

            alert("Profile image updated successfully!");
            setCropperVisible(false);
          } else {
            console.error("Unexpected response:", response);
            alert("Failed to update profile image.");
          }

          await updateLoadingState(100, 300);
        } catch (error) {
          console.error("Error uploading cropped image:", error);
          alert("An error occurred while uploading image.");
        } finally {
          setIsLoading(false);
        }
      }, "image/png");
    }
  };

  // ✅ FIXED: Standardize lastName handling - always use empty string for "no last name"
  const standardizeLastName = (lastName) => {
    // Convert null, undefined, or empty string to ""
    if (!lastName || lastName.trim() === "") {
      return "";
    }
    return lastName.trim();
  };

  // ✅ NEW: Split full name into first and last name
  // Rules:
  // - If one space: everything before is first name, everything after is last name
  // - If multiple spaces: everything before the LAST space is first name, after last space is last name
  // - If no space: entire string is first name, last name is empty
  const splitFullName = (fullName) => {
    if (!fullName || !fullName.trim()) {
      return { firstName: "", lastName: "" };
    }

    const trimmedName = fullName.trim();
    const lastSpaceIndex = trimmedName.lastIndexOf(" ");

    if (lastSpaceIndex === -1) {
      // No space found - entire name is first name
      return {
        firstName: trimmedName,
        lastName: ""
      };
    }

    // Split at the last space
    const firstName = trimmedName.substring(0, lastSpaceIndex).trim();
    const lastName = trimmedName.substring(lastSpaceIndex + 1).trim();

    return {
      firstName,
      lastName
    };
  };

  // ✅ ENHANCED: Fetch profile details with centralized data management
  const fetchProfileDetails = async () => {
    setIsLoading(true);
    try {
      await updateLoadingState(10);
      const details_data = await authService.details();
      await updateLoadingState(40);

      let firstName = "";
      let lastName = "";
      let email = "";
      let userRole = "";
      let mobileNum = "";
      let code = "";
      let orgName = "";

      if (details_data.type === "User") {
        const userData = details_data.details[1];

        // Check if first_name and last_name are properly separated
        // If first_name exists but last_name doesn't, split first_name (from "Person Name" field)
        let apiFirstName = userData.first_name || "";
        let apiLastName = standardizeLastName(userData.last_name);

        if (apiFirstName && !apiLastName) {
          // Person name might be in first_name field, need to split it
          const splitName = splitFullName(apiFirstName);
          firstName = splitName.firstName;
          lastName = splitName.lastName;
        } else {
          firstName = apiFirstName;
          lastName = apiLastName;
        }

        email = userData.email;
        userRole = details_data.details[5].name;
        orgName = details_data.details[7]?.company_name || "";

        const fullMobile = details_data.details[3].mobile || "";
        const apiCountryCode = details_data.details[3].country_code?.replace('+', '') || "";

        mobileNum = fullMobile;
        code = apiCountryCode;
        if (apiCountryCode && fullMobile.startsWith(apiCountryCode)) {
          mobileNum = fullMobile.substring(apiCountryCode.length);
        }

      } else if (details_data.type === "Organization") {
        const orgDetails = details_data.details[1];
        const roleDetails = details_data.details[3];
        const authUserDetails = details_data.details[5];

        // Check if first_name and last_name are properly separated
        // If first_name exists but last_name doesn't, split first_name (from "Person Name" field)
        let apiFirstName = authUserDetails.first_name || "";
        let apiLastName = standardizeLastName(authUserDetails.last_name);

        if (apiFirstName && !apiLastName) {
          // Person name might be in first_name field, need to split it
          const splitName = splitFullName(apiFirstName);
          firstName = splitName.firstName;
          lastName = splitName.lastName;
        } else {
          firstName = apiFirstName;
          lastName = apiLastName;
        }

        email = authUserDetails.email;
        userRole = roleDetails.name;
        orgName = orgDetails.company_name || "";

        // Extract mobile and country code from organization details
        const fullMobile = orgDetails.mobile || "";
        const orgCountryCode = orgDetails.country_code?.replace('+', '') || "";

        // Use the organization country code if available, otherwise infer from mobile
        code = orgCountryCode;
        mobileNum = fullMobile;
        if (orgCountryCode && fullMobile.startsWith(orgCountryCode)) {
          mobileNum = fullMobile.substring(orgCountryCode.length);
        } else if (!code) {
          // Fallback: try to detect country code from mobile prefix
          for (const option of countryOptions) {
            if (option.code !== "" && fullMobile.startsWith(option.code)) {
              code = option.code;
              mobileNum = fullMobile.substring(option.code.length);
              break;
            }
          }
          if (!code) mobileNum = fullMobile;
        }
      }

      // Set display states (ALWAYS use empty string for no lastName)
      setFirstName(firstName);
      setLastName(lastName);
      setMail(email);
      setRole(userRole === "Admin" ? "Client Admin" : userRole);
      setOrganization(orgName);
      setMobile(mobileNum);
      setCountryCode(code);

      // Set edit states (ALWAYS use empty string for no lastName)
      setEditFirstName(firstName);
      setEditLastName(lastName);
      setEditRole(userRole);
      setEditMail(email);
      setEditMobile(mobileNum);
      setEditCountryCode(code);

      // ✅ ENHANCED: Use centralized data manager
      const fullName = lastName
        ? `${firstName} ${lastName}`.trim()
        : firstName || "User";

      UserDataManager.saveUserData({
        fullName,
        firstName,
        lastName,
        email,
        role: userRole,
        companyName: orgName,
        mobile: mobileNum,
        countryCode: code
      });

      await updateLoadingState(70);

      // Fetch profile image
      try {
        const image = await authService.getprofile();
        const url = image.profile_image?.image || image.organization_image?.image;
        if (url) {
          const baseUrl = API_URL2;
          const fullImageUrl = `${baseUrl.replace(/\/$/, "")}${url}`;
          setProfileImage(fullImageUrl);
          // Persist image URL to localStorage so it survives page refresh
          localStorage.setItem("profileImage", fullImageUrl);

          // Dispatch image update event
          window.dispatchEvent(new Event("profileImageUpdated"));
        }
      } catch (error) {
        console.error("Error fetching profile image:", error);
        // Don't clear cached image if fetch fails — keep existing image from localStorage
        const cachedImage = localStorage.getItem("profileImage");
        if (cachedImage && cachedImage !== avatar) {
          setProfileImage(cachedImage);
        }
      }

      await updateLoadingState(100, 300);

      console.log("✅ Profile details fetched and saved:", { fullName, email, userRole });

    } catch (error) {
      console.error("Error fetching profile details:", error);

      // Fallback to localStorage data
      const savedData = UserDataManager.getUserData();
      if (savedData.fullName) {
        setFirstName(savedData.firstName);
        setLastName(savedData.lastName);
        setMail(savedData.email);
        setRole(savedData.role === "Admin" ? "Client Admin" : savedData.role);
        setOrganization(savedData.companyName);
        setMobile(savedData.mobile || "");
        setCountryCode(savedData.countryCode || "");

        setEditFirstName(savedData.firstName);
        setEditLastName(savedData.lastName);
        setEditMail(savedData.email);
        setEditMobile(savedData.mobile || "");
        setEditCountryCode(savedData.countryCode || "");
      }

      localStorage.setItem("profileImage", avatar);
      await updateLoadingState(100, 300);
    } finally {
      setIsLoading(false);
    }
  };

  // ✅ ENHANCED: Force app-wide refresh
  const forceAppRefresh = () => {
    console.log("🔄 Forcing app-wide data refresh");

    // Dispatch multiple events to ensure all components catch it
    window.dispatchEvent(new CustomEvent('forceAppRefresh'));
    window.dispatchEvent(new CustomEvent('userProfileUpdated', {
      detail: {
        forceRefresh: true,
        timestamp: Date.now(),
        source: 'ProfileCard'
      }
    }));
    window.dispatchEvent(new Event('userDataUpdated'));
    window.dispatchEvent(new Event('storage'));

    // Also trigger a storage event for specific keys
    ['name', 'firstName', 'lastName', 'email', 'role'].forEach(key => {
      const event = new StorageEvent('storage', {
        key,
        newValue: localStorage.getItem(key),
        oldValue: localStorage.getItem(key),
        url: window.location.href,
        storageArea: localStorage
      });
      window.dispatchEvent(event);
    });
  };

  // ✅ ENHANCED: Save details with centralized data management
  const handleSaveDetails = async () => {
    setIsLoading(true);
    try {
      await updateLoadingState(20);

      // Validation
      if (!editCountryCode || editCountryCode === "") {
        alert("Please select a country code.");
        setIsLoading(false);
        return;
      }

      if (!editFirstName.trim()) {
        alert("First name is required.");
        setIsLoading(false);
        return;
      }

      const data = await authService.details();
      await updateLoadingState(40);

      let userUuid = null;

      if (data.type === "User") {
        userUuid = data.details[3]?.id;
      } else if (data.type === "Organization") {
        userUuid = data.details[1]?.id;
      }

      if (!userUuid) {
        alert("Error: UUID not found in API response.");
        setIsLoading(false);
        return;
      }

      const selectedCountry = countryOptions.find(
        (opt) => opt.code === editCountryCode
      );
      const expectedLength = selectedCountry ? selectedCountry.mobileLength : 0;

      if (editMobile.length !== expectedLength) {
        alert(
          `Phone number for ${selectedCountry.name} must be ${expectedLength} digits long.`
        );
        setIsLoading(false);
        return;
      }

      if (editCountryCode === "971" && !editMobile.startsWith('5')) {
        alert("UAE phone number must start with 5.");
        setIsLoading(false);
        return;
      }

      // ✅ FIXED: Send empty string for empty last name
      const updatedLastName = editLastName?.trim() || "";
      const updatedProfile = {
        first_name: editFirstName.trim(),
        // Send empty string when last name is empty so backend gets the explicit value
        last_name: updatedLastName,
        email: editMail,
        mobile: editMobile,
        country_code: `+${editCountryCode}`,
      };

      await updateLoadingState(60);
      const response = await authService.saveprofile(userUuid, updatedProfile);

      await updateLoadingState(80);
      if (response) {
        // ✅ ENHANCED: Update state with immediate feedback
        const updatedFirstName = editFirstName.trim();
        const finalLastName = updatedLastName || "";
        const fullName = finalLastName
          ? `${updatedFirstName} ${finalLastName}`.trim()
          : updatedFirstName;

        // Update Profile component display state IMMEDIATELY
        setFirstName(updatedFirstName);
        setLastName(finalLastName);
        setMail(editMail);
        setMobile(editMobile);
        setCountryCode(editCountryCode);

        // ✅ ENHANCED: Use centralized data manager
        UserDataManager.saveUserData({
          fullName,
          firstName: updatedFirstName,
          lastName: finalLastName,
          email: editMail,
          // Keep the display role as-is (e.g., "Client Admin") so UI components
          // reading localStorage don't get an unexpected "Admin" value.
          role: roleFetched,
          companyName: organization,
          mobile: editMobile,
          countryCode: editCountryCode
        });

        // ALSO update the newer storage key and dispatch its event so other
        // components (which may use v3) update immediately in this window.
        try {
          const v3Data = {
            fullName,
            firstName: updatedFirstName,
            lastName: finalLastName,
            email: editMail,
            // preserve display role
            role: roleFetched,
            companyName: organization,
            mobile: editMobile,
            countryCode: editCountryCode,
            lastUpdated: Date.now(),
            version: '3.0'
          };
          localStorage.setItem('userProfileData_v3', JSON.stringify(v3Data));
          window.dispatchEvent(new CustomEvent('userProfileUpdatedV3', { detail: v3Data }));
        } catch (e) {
          console.warn('Failed to write v3 user data:', e);
        }

        // Force app-wide refresh
        forceAppRefresh();

        setShowEditCard(false);
        alert("Profile details updated successfully!");

        // Ensure the saved changes are reflected from the server (persist across refresh)
        try {
          await fetchProfileDetails();
        } catch (err) {
          console.warn('Could not re-fetch profile after save:', err);
        }

        // Optional: Small delay to ensure events are processed
        setTimeout(() => {
          window.dispatchEvent(new Event('profileUpdateComplete'));
        }, 100);

      } else {
        alert("Failed to update profile details.");
      }

      await updateLoadingState(100, 300);
    } catch (error) {
      console.error("Error updating profile details:", error);
      alert("An error occurred while updating profile details.");
      setIsLoading(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearEdits = () => {
    setEditFirstName(firstName);
    setEditLastName(lastName);
    setEditRole(roleFetched);
    setEditMail(mail);
    setEditMobile(mobile);
    setEditCountryCode(countryCode);
  };

  // ✅ FIXED: Comparison with consistent lastName handling
  const isEdited =
    editFirstName.trim() !== firstName.trim() ||
    (editLastName?.trim() || "") !== (lastName?.trim() || "") ||
    editMail !== mail ||
    editMobile !== mobile ||
    editCountryCode !== countryCode;

  const currentMobileMaxLength =
    countryOptions.find((opt) => opt.code === editCountryCode)?.mobileLength ||
    15;

  // ✅ ENHANCED: Sync with localStorage changes in real-time
  useEffect(() => {
    const handleExternalUpdates = () => {
      console.log("🔄 ProfileCard: Detected external user data update");

      const savedData = UserDataManager.getUserData();
      if (savedData.fullName) {
        // Only update if data is different
        if (savedData.firstName !== firstName) {
          setFirstName(savedData.firstName);
          setEditFirstName(savedData.firstName);
        }
        if (savedData.lastName !== lastName) {
          setLastName(savedData.lastName);
          setEditLastName(savedData.lastName);
        }
        if (savedData.email !== mail) {
          setMail(savedData.email);
          setEditMail(savedData.email);
        }
      }
    };

    // Subscribe to centralized updates
    const unsubscribe = UserDataManager.subscribe(handleExternalUpdates);

    // Also listen for legacy events
    const handleLegacyUpdate = (event) => {
      if (event.detail) {
        handleExternalUpdates();
      }
    };

    window.addEventListener("userProfileUpdated", handleLegacyUpdate);
    window.addEventListener("userDataUpdated", handleExternalUpdates);
    window.addEventListener("storage", handleExternalUpdates);

    return () => {
      unsubscribe();
      window.removeEventListener("userProfileUpdated", handleLegacyUpdate);
      window.removeEventListener("userDataUpdated", handleExternalUpdates);
      window.removeEventListener("storage", handleExternalUpdates);
    };
  }, [firstName, lastName, mail]);

  // ✅ ENHANCED: Listen for profile image updates
  useEffect(() => {
    const updateProfileImage = () => {
      setProfileImage(localStorage.getItem("profileImage") || avatar);
    };

    window.addEventListener("profileImageUpdated", updateProfileImage);

    return () => {
      window.removeEventListener("profileImageUpdated", updateProfileImage);
    };
  }, []);

  // ✅ ENHANCED: Initial data fetch with cache consideration
  useEffect(() => {
    const cachedData = UserDataManager.getUserData();
    const cacheAge = Date.now() - cachedData.lastUpdated;

    // If cache is less than 5 minutes old, use it while fetching fresh data
    if (cachedData.lastUpdated > 0 && cacheAge < 300000) {
      console.log("📦 Using cached user data (age:", Math.round(cacheAge / 1000), "seconds)");

      setFirstName(cachedData.firstName);
      setLastName(cachedData.lastName);
      setMail(cachedData.email);
      setRole(cachedData.role === "Admin" ? "Client Admin" : cachedData.role);
      setOrganization(cachedData.companyName);
      setMobile(cachedData.mobile || "");
      setCountryCode(cachedData.countryCode || "");

      setEditFirstName(cachedData.firstName);
      setEditLastName(cachedData.lastName);
      setEditMail(cachedData.email);
      setEditMobile(cachedData.mobile || "");
      setEditCountryCode(cachedData.countryCode || "");
    }

    // Always fetch fresh data in background
    fetchProfileDetails();

  }, []);

  if (isLoading) {
    return (
      <div className="loading-popup">
        <div className="loading-popup-content">
          <Loader type="box-up" bgColor={"#000b58"} color={"#000b58"} size={100} />
          <p>{loadingPercentage}% Loading...</p>
        </div>
      </div>
    );
  }

  // ✅ FIXED: Get full name for display with consistent lastName handling
  const fullName = lastName?.trim()
    ? `${firstName} ${lastName}`.trim()
    : firstName || "User";

  return (
    <>
      <div className={`profile-container ${showEditCard ? "shift-left" : ""}`}>
        <div className="profile-card"
          style={{ width: 300, height: 400 }}>
          <div className="profile-photo">
            {profileImage && profileImage !== avatar && !profileImage.includes('candidate-profile') ? (
              <img
                className="profile_img"
                src={profileImage}
                alt="Profile"
              />
            ) : (
              <div
                className="profile-initials"
                style={{
                  background: iconColor,
                  width: "80px",
                  height: "80px",
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "22px",
                  fontWeight: "500",
                  color: "#fff",
                  letterSpacing: "1px"
                }}
              >
                {getInitials(fullName || nameFromHeader)}
              </div>
            )}

            <div
              className="edit-icon-wrapper"
              onClick={() => fileInputRef.current.click()}
            >
              <Pencil size={18} className="pencil-icon" />
            </div>
          </div>

          <h2 className="profile-name">{fullName}</h2>
          <p className="profile-role">Role: {roleFetched}</p>
          <p className="profile-role">Organization: {organization}</p>
          <p className="profile-location">Email: {mail}</p>
          <p className="profile-role">Phone: +{countryCode} {mobile}</p>

          <div className="divider-container">
            <div className="profile-divider"></div>
          </div>

          <button className="edit-btn" onClick={() => setShowEditCard(true)}>
            Edit
          </button>

          <input
            type="file"
            ref={fileInputRef}
            style={{ display: "none" }}
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files[0];
              if (file) {
                const reader = new FileReader();
                reader.onloadend = () => {
                  setImageToCrop(reader.result);
                  setCropperVisible(true);
                };
                reader.readAsDataURL(file);
              }
            }}
          />
        </div>

        {showEditCard && (
          <div className="profile-edit-card">
            <div className="edit-card-header">
              <button className="backbutton" onClick={() => setShowEditCard(false)}>
                <ArrowBackIosNewSharpIcon />
              </button>
              <h2 className="profile-title">Edit Profile</h2>
              <div></div>
            </div>

            <div className="profile-form">
              <div className="input-group">
                <label>First Name:</label>
                <input
                  type="text"
                  value={editFirstName}
                  onChange={(e) => setEditFirstName(e.target.value)}
                  placeholder="Enter first name"
                />
              </div>

              <div className="input-group">
                <label>Last Name:</label>
                <input
                  type="text"
                  value={editLastName}
                  onChange={(e) => setEditLastName(e.target.value)}
                  placeholder="Enter last name (optional)"
                />
              </div>

              <div className="input-group">
                <label>Role:</label>
                <input type="text" value={roleFetched} disabled />
              </div>

              <div className="input-group">
                <label>Email address:</label>
                <input type="email" value={editMail} disabled />
              </div>

              <div className="input-group phone-input-group">
                <label>Phone number:</label>
                <div className="phone-input-fields">
                  <select
                    value={editCountryCode}
                    onChange={(e) => {
                      setEditCountryCode(e.target.value);
                      if (e.target.value === "") {
                        setEditMobile("");
                      }
                    }}
                    className="country-code-select"
                  >
                    {countryOptions.map((option) => (
                      <option
                        key={option.code}
                        value={option.code}
                        disabled={option.code === ""}
                      >
                        {option.code === "" ? option.name : `+${option.code} (${option.name})`}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    value={editMobile || ''}
                    onChange={(e) => {
                      let val = e.target.value.replace(/\D/g, "");
                      const selectedOption = countryOptions.find(opt => opt.code === editCountryCode);
                      const maxLength = selectedOption ? selectedOption.mobileLength : 15;
                      val = val.substring(0, maxLength);
                      setEditMobile(val);
                    }}
                    maxLength={currentMobileMaxLength}
                    placeholder="Enter mobile number"
                    className="mobile-number-input"
                  />
                </div>
              </div>
            </div>

            <div className="edit-actions">
              <Button
                variant="outlined"
                className="clear-btn"
                color="secondary"
                onClick={handleClearEdits}
                disabled={!isEdited}
                sx={{
                  borderRadius: "4px",
                  padding: "8px 26px",
                  textTransform: "uppercase",
                  fontWeight:500,
                  fontSize: "13px",
                  
                }}
              >
                Clear
              </Button>

              <Button
                variant="contained"
                onClick={handleSaveDetails}
                disabled={!isEdited || !editCountryCode || !editFirstName.trim()}
                sx={{
                  backgroundColor: "#0875bd",
                  color: "#fff",
                  borderRadius: "4px",
                  padding: "8px 26px",
                  textTransform: "uppercase",
                  fontWeight: 500,
                  fontSize: "13px",
                  boxShadow: "0 3px 8px rgba(0,0,0,0.15)",
                  '&:hover': {
                    backgroundColor: "primary-main",
                    boxShadow: "0 4px 10px rgba(0,0,0,0.2)"
                  }
                }}
              >
                Save Details
              </Button>
            </div>

          </div>
        )}
      </div>

      <div className={`cropper-modal ${cropperVisible ? "show" : ""}`}>
        <div className="cropper-modal-content">
          <h2 className="cropper-header">Crop Your Photo</h2>
          <div className="cropper-container">
            <Cropper
              ref={cropperRef}
              src={imageToCrop}
              style={{ height: "220px", width: "100%" }}
              aspectRatio={1}
              guides={false}
            />
          </div>
          <div className="cropper-actions">
            <button className="btn-save-crop" onClick={handleSaveCroppedImage}>
              Save
            </button>

            <button
              onClick={() => setCropperVisible(false)}
              className="btn-cancel-crop"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

export default ProfileCard;
