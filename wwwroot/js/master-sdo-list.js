// @ts-nocheck
        // ─────────────────────────────────────────────
        // Init
        // ─────────────────────────────────────────────
        $(document).ready(function() {

            $('#tblSDO').DataTable({

                dom: 'lBfrtip',

                responsive: true,
                autoWidth: false,

                pageLength: 10,

                lengthMenu: [
                    [10, 25, 50, 100],
                    [10, 25, 50, 100]
                ],

                paging: true,
                searching: true,
                ordering: true,
                info: true,

                columnDefs: [
                    {
                        responsivePriority: 1,
                        targets: 8
                    },
                    {
                        responsivePriority: 2,
                        targets: 0
                    }
                ],

                buttons: [
                    {
                        extend: 'print',
                        title: 'SDO Master'
                    },
                    {
                        extend: 'excelHtml5',
                        title: 'SDO Master'
                    }
                ]
            });


            loadDistricts();

        });

        //─────────────────────────────────────────────
        // Print
        //─────────────────────────────────────────────
        $("#btnPrint").click(function() {

            window.print();

        });

        //─────────────────────────────────────────────
        // Excel
        //─────────────────────────────────────────────
        $("#btnExcel").click(function() {

            let table = document.getElementById("tblSDO");

            let html = table.outerHTML;

            let url = 'data:application/vnd.ms-excel,' + encodeURIComponent(html);

            let a = document.createElement('a');

            a.href = url;

            a.download = 'SDOMaster.xls';

            a.click();

        });

        var sdoModal = new bootstrap.Modal(document.getElementById('sdoModal'));

        //─────────────────────────────────────────────
        // Load District Dropdown
        //─────────────────────────────────────────────
        function loadDistricts() {
            var token = $('input[name="__RequestVerificationToken"]').val();
            $.ajax({
                url: '/Master/GetDistricts',

                type: 'GET',

                headers: {
                    RequestVerificationToken: token
                },

                success: function(data) {

                    $("#DistrictName").empty();

                    $("#DistrictName").append('<option value="">Select District</option>');

                    $.each(data, function(i, item) {

                        $("#DistrictName").append(

                            '<option value="' + item.districtMastId + '">' +

                            item.districtNameEng +

                            '</option>'

                        );

                    });

                },
                error: function() {
                    GCMS.alert("Save Failed");
                }

            });

        }

        //─────────────────────────────────────────────
        // Add
        //─────────────────────────────────────────────
        $("#btnAddSDO").click(function() {

            $("#SdoMastId").val('');
            $("#DistrictName").val('');
            $("#SdoName").val('');
            $("#SdoNameEng").val('');
            $("#SdoCode").val('');
            $("#PCode").val('');

            $("#Inactive").prop("checked", false);

            $("#errDistrictName").text('');
            $("#errSdoName").text('');
            $("#errSdoNameEng").text('');
            $("#errSdoCode").text('');

            sdoModal.show();

        });

        //─────────────────────────────────────────────
        // Edit
        //─────────────────────────────────────────────
        $(document).on("click", ".edit", function() {

            var id = $(this).data("id");

            $.ajax({

                url: '/Master/GetSDO',

                type: 'GET',

                data: { id: id },

                success: function(data) {

                    $("#SdoMastId").val(data.sdoMastId);

                    $("#DistrictName").val(data.districtMastId);

                    $("#SdoName").val(data.sdoName);

                    $("#SdoNameEng").val(data.sdoNameEng);

                    $("#SdoCode").val(data.sdoCode);

                    $("#PCode").val(data.pcode);

                    $("#Inactive").prop("checked", data.inactive === "T");

                    sdoModal.show();

                }

            });

        });

        //─────────────────────────────────────────────
        // Save
        //─────────────────────────────────────────────
        $("#btnSave").click(function() { debugger
            var token = $('input[name="__RequestVerificationToken"]').val();
            let isValid = true;

            $("#errDistrictName").text('');
            $("#errSdoName").text('');
            $("#errSdoNameEng").text('');
            $("#errSdoCode").text('');

            if ($("#DistrictName").val() == "") {

                $("#errDistrictName").text("District is required");

                isValid = false;

            }

            if ($("#SdoName").val().trim() == "") {

                $("#errSdoName").text("SDO Name is required");

                isValid = false;

            }

            if ($("#SdoNameEng").val().trim() == "") {

                $("#errSdoNameEng").text("SDO English Name is required");

                isValid = false;

            }

            if ($("#SdoCode").val().trim() == "") {

                $("#errSdoCode").text("SDO Code is required");

                isValid = false;

            }

            if (!isValid)
                return;

            $.ajax({

                url: '/Master/SaveSDO',

                type: 'POST',

                headers: {
                    RequestVerificationToken: token
                },

                data: {

                    SdoMastId: $("#SdoMastId").val(),

                    DistrictName: $("#DistrictName").val(),

                    SdoName: $("#SdoName").val(),

                    SdoNameEng: $("#SdoNameEng").val(),

                    SdoCode: $("#SdoCode").val(),

                    Pcode: $("#PCode").val(),

                    Inactive: $("#Inactive").is(":checked") ? "T" : "F"

                },

                success: function(r) {

                    if (r.success) {

                        sdoModal.hide();

                        location.reload();

                    }
                    else {

                        GCMS.alert(r.message);

                    }

                },

                error: function() {

                    GCMS.alert("Save Failed");

                }

            });

        });

        //─────────────────────────────────────────────
        // Delete
        //─────────────────────────────────────────────
        $(document).on("click", ".delete", function() {
            var id = $(this).data("id");

            GCMS.confirm("Are you sure want to delete?", function() {
                $.ajax({
                    url: '/Master/DeleteSDO',
                    type: 'POST',
                    data: { id: id },
                    success: function(r) {
                        if (r.success) {
                            location.reload();
                        }
                    },
                    error: function() {
                        GCMS.alert("Delete Failed");
                    }
                });
            });

        });

    