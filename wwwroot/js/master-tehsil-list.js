// @ts-nocheck
        $(document).ready(function() {

            loadTehsil();
            loadStates();
            loadDivisions();

            //==========================
            // Add New
            //==========================
            $("#btnAdd").click(function() {
                clearForm();
                $("#hdnTehsilId").val(0);
                $("#tehsilModalLabel").text("Add Tehsil");
                $("#tehsilModal").modal("show");
            });

            //==========================
            // Save
            //==========================
            $("#btnSave").click(function() {
                var token = $('input[name="__RequestVerificationToken"]').val();

                if ($("#StateId").val() == "") {
                    GCMS.alert("Select State");
                    return;
                }

                if ($("#DistrictId").val() == "") {
                    GCMS.alert("Select District");
                    return;
                }

                if ($("#TehsilName").val().trim() == "") {
                    GCMS.alert("Enter Tehsil Name");
                    return;
                }

                var model = {
                    TehsilMastId: $("#hdnTehsilId").val(),
                    StateId: $("#StateId").val(),
                    DistIdOld: $("#DistrictId").val(),
                    SdoNameId: $("#SdoId").val(),
                    TehsilName: $("#TehsilName").val().trim(),
                    TehsilCode: $("#TehsilCode").val(),
                    TehsilEng: $("#TehsilEng").val(),
                    GisTehsilId: $("#GisTehsilId").val(),
                    ApnaKhataId: $("#ApnaKhataId").val(),
                    Inactive: $("#Inactive").is(":checked") ? "T" : "F"
                };

                $.ajax({
                    url: "/Master/SaveTehsil",
                    type: "POST",
                    headers: {
                        RequestVerificationToken: token
                    },
                    data: model,
                    success: function(r) {
                        if (r.success) {
                            $("#tehsilModal").modal("hide");
                            loadTehsil();
                            GCMS.alert(r.message);
                        } else {
                            GCMS.alert(r.message);
                        }
                    },
                    error: function() {
                        GCMS.alert("Error while saving.");
                    }
                });
            });

            //==============================
            // Load Districts By State
            // ✅ moved inside document.ready so the event binds correctly
            //==============================
            $("#StateId").change(function() {

                var stateId = $(this).val();

                $("#DistrictId").empty();
                $("#DistrictId").append('<option value="">Select District</option>');

                if (stateId == "") return;

                $.ajax({
                    url: "/Master/GetDistricts",
                    type: "GET",
                    data: { stateId: stateId },
                    success: function(data) {
                        $.each(data, function(i, item) {
                            $("#DistrictId").append(
                                '<option value="' + item.districtMastId + '">' +
                                item.districtName +
                                '</option>'
                            );
                        });
                    }
                });
            }); // ✅ closing brace was missing

        }); // end document.ready


        //=====================================
        // Load Grid
        //=====================================
        function loadTehsil(page = 1) {

            $.ajax({
                url: "/Master/GetTehsilList",
                type: "GET",
                data: { pageNo: page },
                success: function(result) {

                    $("#tblTehsil tbody").html("");

                    if (!result || result.length === 0) {
                        $("#tblTehsil tbody").append(
                            "<tr><td colspan='7' class='text-center'>No records found.</td></tr>"
                        );
                        return;
                    }

                    $.each(result, function(i, item) {

                        var inactive = item.inactive == "T"
                            ? "<span class='badge bg-danger'>Inactive</span>"
                            : "<span class='badge bg-success'>Active</span>";

                        var row = "<tr>" +
                            "<td>" + (item.tehsilMastId ?? "") + "</td>" +
                            "<td>" + (item.stateName ?? "") + "</td>" +
                            "<td>" + (item.districtName ?? "") + "</td>" +
                            "<td>" + (item.tehsilName ?? "") + "</td>" +
                            "<td>" + (item.tehsilCode ?? "") + "</td>" +
                            "<td>" + (item.tehsilEng ?? "") + "</td>" +
                            "<td>" + inactive + "</td>" +
                            "<td>" +
                            "<button class='btn btn-warning btn-sm me-1' onclick='editTehsil(" + item.tehsilMastId + ")'>" +
                            "<i class='bi bi-pencil'></i>" +
                            "</button>" +
                            "<button class='btn btn-danger btn-sm' onclick='deleteTehsil(" + item.tehsilMastId + ")'>" +
                            "<i class='bi bi-trash'></i>" +
                            "</button>" +
                            "</td>" +
                            "</tr>";

                        $("#tblTehsil tbody").append(row);
                    });
                }
            });
        }


        //=====================================
        // Edit
        //=====================================
        function editTehsil(id) {

            $.ajax({
                url: "/Master/GetTehsil",
                type: "GET",
                data: { id: id },
                success: function(r) {

                    $("#hdnTehsilId").val(r.tehsilMastId);
                    $("#StateId").val(r.stateId).trigger("change"); // ✅ trigger to load districts
                    $("#TehsilName").val(r.tehsilName);
                    $("#TehsilCode").val(r.tehsilCode);
                    $("#TehsilEng").val(r.tehsilEng);
                    $("#GisTehsilId").val(r.gisTehsilId);
                    $("#ApnaKhataId").val(r.apnaKhataId);
                    $("#Inactive").prop("checked", r.inactive == "T");
                    $("#tehsilModalLabel").text("Edit Tehsil");

                    // ✅ wait for districts to load before setting district value
                    setTimeout(function() {
                        $("#DistrictId").val(r.distIdOld);
                        $("#SdoId").val(r.sdoNameId);
                        $("#tehsilModal").modal("show");
                    }, 500);
                }
            });
        }


        //=====================================
        // Delete
        //=====================================
        function deleteTehsil(id) {
            GCMS.confirm("Are you sure you want to delete this Tehsil?", function() {
                $.ajax({
                    url: "/Master/DeleteTehsil",
                    type: "POST",
                    data: { id: id },
                    success: function(r) {
                        if (r.success) {
                            loadTehsil();
                            GCMS.alert(r.message);
                        } else {
                            GCMS.alert(r.message);
                        }
                    },
                    error: function() {
                        GCMS.alert("Error while deleting.");
                    }
                });
            });
        }


        //=====================================
        // Clear Form
        //=====================================
        function clearForm() {
            $("#hdnTehsilId").val(0);
            $("#StateId").val("");
            $("#DistrictId").empty().append('<option value="">Select District</option>');
            $("#SdoId").val("");
            $("#TehsilName").val("");
            $("#TehsilCode").val("");
            $("#TehsilEng").val("");
            $("#GisTehsilId").val("");
            $("#ApnaKhataId").val("");
            $("#Inactive").prop("checked", false);
        }


        //==============================
        // Load States
        //==============================
        function loadStates() {
            $.ajax({
                url: "/Master/GetStates",
                type: "GET",
                success: function(data) {
                    $("#StateId").empty();
                    $("#StateId").append('<option value="">Select State</option>');
                    $.each(data, function(i, item) {
                        $("#StateId").append(
                            '<option value="' + item.stateMastId + '">' +
                            item.stateName +
                            '</option>'
                        );
                    });
                }
            });
        }


        //==============================
        // Load Divisions
        //==============================
        function loadDivisions() {
            $.ajax({
                url: "/Master/GetDivisions",
                type: "GET",
                success: function(data) {
                    $("#DivisionId").empty();
                    $("#DivisionId").append('<option value="">Select Division</option>');
                    $.each(data, function(i, item) {
                        $("#DivisionId").append(
                            '<option value="' + item.divisionMastId + '">' +
                            item.divisionName +
                            '</option>'
                        );
                    });
                }
            });
        }

    