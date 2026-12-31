// @ts-nocheck
var caseRegistrationConfig = JSON.parse(document.getElementById("caseRegistrationConfig").textContent);

                   
                    $(document).ready(function () {

                        function toggleImpugnedDate() {

                            var isImpugned = $("#IsImpungned").is(":checked");

                            $("#DateofImpugnedOrder").prop("disabled", !isImpugned);

                            // Checkbox OFF hone par date clear karein
                            if (!isImpugned) {
                                $("#DateofImpugnedOrder").val("");
                            }
                        }

                        // Page load par checkbox ki existing value check karein
                        toggleImpugnedDate();

                        // Checkbox change event
                        $("#IsImpungned").on("change", function () {
                            toggleImpugnedDate();
                        });

                        // ============================================
                        // 1. STEP NAVIGATION
                        // ============================================

                        function showStep(step) {
                            $(".step-panel").removeClass("active");
                            $("#step" + step).addClass("active");

                            $(".wizard-step").removeClass("active");
                            $("#wizard" + step).addClass("active");
                        }


                        // ============================================
                        // 2. COMMON HELPER FUNCTIONS
                        // ============================================

                        // Always return string to avoid undefined/type errors.
                        function value(name) {
                            return String($("[name='" + name + "']").val() ?? "").trim();
                        }

                        function isChecked(name) {
                            return $("[name='" + name + "']").is(":checked");
                        }

                        function alertRequired(message) {
                            window.GCMS.alert(message, "warning");
                            return false;
                        }

                        function getResponseValue(response, camelCaseName, pascalCaseName) {
                            if (!response) return undefined;

                            if (response[camelCaseName] !== undefined) {
                                return response[camelCaseName];
                            }

                            return response[pascalCaseName];
                        }

                        function isSuccess(response) {
                            return getResponseValue(response, "success", "Success") === true;
                        }

                        function getMessage(response) {
                            return String(
                                getResponseValue(response, "message", "Message")
                                || "Unable to process request."
                            );
                        }


                        // ============================================
                        // 3. STEP 1 VALIDATION - BASIC DETAILS
                        // ============================================

                        function validateStep1() {

                            if (!value("InstitutionDate"))
                                return alertRequired("Please enter Institution Date.");

                            if (!value("CaseNumber"))
                                return alertRequired("Please enter Case Number.");

                            if (!value("CaseTypeId"))
                                return alertRequired("Please select Case Type.");

                            if (!value("CaseSubjectId"))
                                return alertRequired("Please select Case Subject.");

                            if (!value("CasePurposeId"))
                                return alertRequired("Please select Case Purpose.");

                            if (!value("HearingDate"))
                                return alertRequired("Please enter Hearing Date.");

                            if (!value("BenchTypeId"))
                                return alertRequired("Please select Bench Type.");


                            // Case Number Format: 12345/2026

                            var caseNo = value("CaseNumber");

                            if (!/^\d{5}\/\d{4}$/.test(caseNo)) {
                                return alertRequired(
                                    "Please enter valid Case Number. Format should be 12345/2026."
                                );
                            }


                            // Impugned Order Validation

                            if (isChecked("IsImpungned") && !value("DateofImpugnedOrder")) {
                                return alertRequired(
                                    "Please enter Date of Impugned Order."
                                );
                            }


                            // Impugned Order Date Validation

                            var impugnedDate = value("DateofImpugnedOrder");
                            var institutionDate = value("InstitutionDate");
                            var hearingDate = value("HearingDate");

                            if (impugnedDate && institutionDate && impugnedDate > institutionDate) {
                                return alertRequired(
                                    "Date of Impugned Order cannot be greater than Institution Date."
                                );
                            }


                            // Hearing Date Validation

                            if (institutionDate && hearingDate && institutionDate > hearingDate) {
                                return alertRequired(
                                    "Hearing Date must be greater than or equal to Institution Date."
                                );
                            }

                            return true;
                        }


                        // ============================================
                        // 4. STEP 2 VALIDATION - APPELLANT DETAILS
                        // ============================================

                        function validateStep2() {

                            if (!value("AppellantName"))
                                return alertRequired("Please enter Appellant Name.");

                            if (!value("DesignationId"))
                                return alertRequired("Please select Appellant Designation.");

                            if (!value("DistrictId"))
                                return alertRequired("Please select Appellant District.");


                            var mobile = value("MobileNumber");

                            if (mobile && !/^\d{10}$/.test(mobile)) {
                                return alertRequired(
                                    "Please enter valid Appellant Mobile Number."
                                );
                            }


                            var advocateMobile = value("AdvocateMobile");

                            if (advocateMobile && !/^\d{10}$/.test(advocateMobile)) {
                                return alertRequired(
                                    "Please enter valid Appellant Advocate Mobile Number."
                                );
                            }

                            return true;
                        }


                        // ============================================
                        // 5. STEP 3 VALIDATION - RESPONDENT DETAILS
                        // ============================================

                        function validateStep3() {

                            if (!value("DepartmentId")) {
                                return alertRequired(
                                    "Please select Respondent Department."
                                );
                            }


                            var respondentMobile = value("RespondentAdvocateMobile");

                            if (respondentMobile && !/^\d{10}$/.test(respondentMobile)) {
                                return alertRequired(
                                    "Please enter valid Respondent Advocate Mobile Number."
                                );
                            }

                            return true;
                        }


                        // ============================================
                        // 6. RESPONDENT ADVOCATE AJAX
                        // ============================================

                        // Saved Advocate ID for Edit Mode

                        var savedRespondentAdvocateId =
                            String(caseRegistrationConfig.respondentAdvocateId == null ? '' : caseRegistrationConfig.respondentAdvocateId).trim();


                        function loadRespondentAdvocates(departmentId, selectedId) {

                            var respondentDropdown = $("#RespondentAdvocateId");

                            // Reset dropdown

                            respondentDropdown.empty();

                            respondentDropdown.append(
                                $("<option></option>")
                                    .val("")
                                    .text("Select Respondent Advocate")
                            );


                            departmentId = String(departmentId ?? "").trim();

                            if (!departmentId) {
                                return;
                            }


                            $.ajax({

                                url: caseRegistrationConfig.getRespondentAdvocatesUrl,

                                type: "GET",

                                data: {
                                    departmentId: departmentId
                                },

                                success: function (response) {

                                    console.log("Controller Response:", response);


                                    if (!isSuccess(response)) {
                                        GCMS.alert(getMessage(response), "error");
                                        return;
                                    }


                                    var data = getResponseValue(
                                        response,
                                        "data",
                                        "Data"
                                    );


                                    if (!Array.isArray(data) || data.length === 0) {

                                        respondentDropdown.empty();

                                        respondentDropdown.append(
                                            $("<option></option>")
                                                .val("")
                                                .text("No Advocate Found")
                                        );

                                        return;
                                    }


                                    // Populate Advocate Dropdown

                                    $.each(data, function (index, advocate) {

                                        var advocateId = getResponseValue(
                                            advocate,
                                            "mastRcsatAdvocateId",
                                            "MastRcsatAdvocateId"
                                        );

                                        var advocateName = getResponseValue(
                                            advocate,
                                            "advEngHi",
                                            "AdvEngHi"
                                        );


                                        if (advocateId === undefined || advocateId === null) {
                                            return;
                                        }


                                        respondentDropdown.append(
                                            $("<option></option>")
                                                .val(String(advocateId))
                                                .text(String(advocateName ?? ""))
                                        );

                                    });


                                    // Select previously saved Advocate in Edit Mode

                                    var idToSelect = String(selectedId ?? "").trim();

                                    if (idToSelect !== "") {

                                        respondentDropdown.val(idToSelect);

                                        if (respondentDropdown.val() === null) {
                                            console.warn(
                                                "Saved Respondent Advocate ID not found:",
                                                idToSelect
                                            );
                                        }
                                    }

                                },

                                error: function (xhr, status, error) {

                                    console.error("AJAX Error:", status, error);
                                    console.error("Response:", xhr.responseText);

                                    GCMS.alert("Unable to load Respondent Advocates.");
                                }

                            });

                        }


                        // Department Change Event

                        $("#DepartmentId").on("change", function () {

                            var departmentId = String($(this).val() ?? "");

                            // New department means no previously selected advocate

                            loadRespondentAdvocates(departmentId, null);

                        });


                        // Edit Mode: Load saved department and advocate automatically

                        var selectedDepartmentId = String($("#DepartmentId").val() ?? "");

                        if (selectedDepartmentId !== "") {

                            loadRespondentAdvocates(
                                selectedDepartmentId,
                                savedRespondentAdvocateId
                            );
                        }


                        // ============================================
                        // 7. STEP BUTTON EVENTS
                        // ============================================

                        $("#btnStep1").on("click", function (e) {

                            e.preventDefault();

                            if (validateStep1()) {
                                showStep(2);
                            }

                        });


                        $("#btnStep2").on("click", function (e) {

                            e.preventDefault();

                            if (validateStep2()) {
                                showStep(3);
                            }

                        });


                        $("#btnStep3").on("click", function (e) {

                            e.preventDefault();

                            if (validateStep3()) {
                                showStep(4);
                            }

                        });


                        // ============================================
                        // 8. FINISH REGISTRATION - AJAX POST
                        // ============================================

                        $("#btnFinish").on("click", function (e) {

                            e.preventDefault();

                            if (
                                !validateStep1() ||
                                !validateStep2() ||
                                !validateStep3()
                            ) {
                                return;
                            }

                            var form = $("#frmCaseRegistration");

                            if (!form.length) {
                                GCMS.alert("Registration form not found.", "error");
                                return;
                             }

                            $.ajax({

                                url: caseRegistrationConfig.saveFullCaseRegistrationUrl,

                                type: "POST",

                                data: form.serialize(),

                                success: function (response) {

                                    if (isSuccess(response)) {

                                        // OK dabane ke baad hi redirect
                                        GCMS.alert(getMessage(response), "success", function () {
                                            window.location.href =
                                                caseRegistrationConfig.caseRegistrationListUrl;
                                        });

                                    } else {

                                        GCMS.alert(getMessage(response), "error");

                                    }

                                },

                                error: function (xhr, status, error) {
                                    console.error("AJAX Error:", status, error);
                                    console.error("Response:", xhr.responseText);

                                    GCMS.alert("Unable to load Respondent Advocates.", "error");
                                }

                            });

                        });


                        // ============================================
                        // 9. BACK BUTTON EVENTS
                        // ============================================

                        $("#btnBack1").on("click", function (e) {
                            e.preventDefault();
                            showStep(1);
                        });


                        $("#btnBack2").on("click", function (e) {
                            e.preventDefault();
                            showStep(2);
                        });


                        $("#btnBack3").on("click", function (e) {
                            e.preventDefault();
                            showStep(3);
                        });


                        // ============================================
                        // 10. PRIVATE PARTY - BUILD NEW ROW
                        // ============================================

                        function buildPrivatePartyRow(index) {

                            var rowNumber = index + 1;

                            // Clone existing advocate dropdown options

                            var firstDropdown = $("#privatePartyRows select:first");

                            var advocateOptions = firstDropdown.length
                                ? firstDropdown.html()
                                : '<option value="">Select Advocate</option>';


                            advocateOptions = advocateOptions ||
                                '<option value="">Select Advocate</option>';


                            return '<tr>'

                                + '<td>'
                                + '<input type="checkbox" class="row-check private-party-select" />'
                                + '</td>'

                                + '<td class="serial-cell">'
                                + rowNumber
                                + '</td>'

                                + '<td>'
                                + '<input name="PrivateParties[' + index + '].PartyName" class="form-control" />'
                                + '</td>'

                                + '<td>'
                                + '<input name="PrivateParties[' + index + '].Designation" class="form-control" />'
                                + '</td>'

                                + '<td>'
                                + '<select name="PrivateParties[' + index + '].AdvocateId" class="form-select">'
                                + advocateOptions
                                + '</select>'
                                + '</td>'

                                + '</tr>';

                        }


                        // ============================================
                        // 11. PRIVATE PARTY - REFRESH ROW INDEX
                        // ============================================

                        function refreshPrivatePartyRows() {

                            $("#privatePartyRows tr").each(function (index) {

                                var row = $(this);

                                row.find(".serial-cell").text(index + 1);


                                row.find("input[name$='.PartyName']")
                                    .attr("name", "PrivateParties[" + index + "].PartyName");


                                row.find("input[name$='.Designation']")
                                    .attr("name", "PrivateParties[" + index + "].Designation");


                                row.find("select[name$='.AdvocateId']")
                                    .attr("name", "PrivateParties[" + index + "].AdvocateId");

                            });

                        }


                        // ============================================
                        // 12. ADD PRIVATE PARTY
                        // ============================================

                        $("#btnAddPrivateParty").on("click", function (e) {

                            e.preventDefault();

                            var index = $("#privatePartyRows tr").length;

                            $("#privatePartyRows").append(
                                buildPrivatePartyRow(index)
                            );

                        });


                        // ============================================
                        // 13. SELECT ALL PRIVATE PARTIES
                        // ============================================

                        $("#chkAllPrivateParties").on("change", function () {

                            var checked = $(this).is(":checked");

                            $(".private-party-select").prop("checked", checked);

                        });


                        // ============================================
                        // 14. DELETE PRIVATE PARTY
                        // ============================================

                        $("#btnDeletePrivateParty").on("click", function (e) {

                            e.preventDefault();

                            var selectedRows = $(
                                "#privatePartyRows .private-party-select:checked"
                            ).closest("tr");


                            if (selectedRows.length === 0) {
                                return;
                            }


                            var allRows = $("#privatePartyRows tr");
                            var totalRows = allRows.length;


                            // At least one row should remain

                            if (selectedRows.length >= totalRows) {

                                // Keep first row and clear its values

                                selectedRows.not(":first").remove();

                                var firstRow = $("#privatePartyRows tr:first");

                                firstRow.find("input:not([type='checkbox']), select")
                                    .val("");

                                firstRow.find(".private-party-select")
                                    .prop("checked", false);

                            } else {

                                selectedRows.remove();

                            }


                            $("#chkAllPrivateParties").prop("checked", false);


                            // Refresh indexes

                            refreshPrivatePartyRows();

                        });


                    });

                