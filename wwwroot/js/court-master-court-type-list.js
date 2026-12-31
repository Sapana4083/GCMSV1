// @ts-nocheck
        // ── Init ─────────────────────────────────────────────
        $(document).ready(function() {

            $('#tblCourtType').DataTable({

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
                        title: 'Court Type Master'
                    },

                    {
                        extend: 'excelHtml5',
                        title: 'Court Type Master'
                    }

                ]

            });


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

            let table = document.getElementById("tblCourtType");

            let html = table.outerHTML;

            let url = 'data:application/vnd.ms-excel,' +
                encodeURIComponent(html);

            let a = document.createElement('a');

            a.href = url;

            a.download = 'CourtTypeMaster.xls';

            a.click();

        });


        //─────────────────────────────────────────────
        // Modal
        //─────────────────────────────────────────────

        var courtTypeModal = new bootstrap.Modal(
            document.getElementById('courtTypeModal')
        );


        //─────────────────────────────────────────────
        // Add Court Type
        //─────────────────────────────────────────────

        $("#btnAddCourtType").click(function() {

            $("#CourtTypeMastId").val('');

            $("#DepartId").val('');

            $("#CourtCategory").val('');

            $("#CourtGroupCode").val('');

            $("#CourtType").val('');

            $("#CourtTypeName").val('');

            $("#CourtTypeName").val('');

            $("#HierarchyLevel").val('');

            $("#DispOrder").val('');

            $("#InActive").prop("checked", "F");

            $(".text-danger").text('');

            courtTypeModal.show();

        });


        //─────────────────────────────────────────────
        // Edit
        //─────────────────────────────────────────────

        $(document).on("click", ".edit", function() {

            var id = $(this).data("id");

            $.ajax({

                url: '/CourtMaster/GetCourtType',

                type: 'GET',

                data: {
                    id: id
                },

                success: function(data) {

                    if (!data) {

                        GCMS.alert("No data returned.");

                        return;

                    }

                    $("#CourtTypeMastId").val(data.courtTypeMastId);

                    $("#DepartId").val(data.departId);

                    $("#CourtCategory").val(data.courtCategory);

                    $("#CourtGroupCode").val(data.courtGroupCode);

                    $("#CourtType").val(data.courtType);

                    $("#CourtTypeName").val(data.courtTypeName);

                    $("#CourtTypeName").val(data.courtTypeName);

                    $("#HierarchyLevel").val(data.hierarchyLevel);

                    $("#DispOrder").val(data.dispOrder);

                    $("#InActive").prop("checked", "F");

                    $(".text-danger").text('');

                    courtTypeModal.show();

                }

            });

        });


        //─────────────────────────────────────────────
        // Save
        //─────────────────────────────────────────────

        $("#btnSave").click(function() {

            var token = $('input[name="__RequestVerificationToken"]').val();

            let isValid = true;

            $(".text-danger").text('');

            if ($("#DepartId").val() == "") {

                $("#errDepartId").text("Department is required");

                isValid = false;

            }

            if ($("#CourtCategory").val() == "") {

                $("#errCourtCategory").text("Court Category is required");

                isValid = false;

            }

            if ($("#CourtType").val().trim() == "") {

                $("#errCourtType").text("Court Type is required");

                isValid = false;

            }

            if ($("#CourtTypeName").val().trim() == "") {

                $("#errCourtTypeName").text("Court Detail is required");

                isValid = false;

            }

            if ($("#HierarchyLevel").val() == "") {

                $("#errHierarchyLevel").text("Hierarchy Level is required");

                isValid = false;

            }

            if ($("#DispOrder").val() == "") {

                $("#errDispOrder").text("Display Order is required");

                isValid = false;

            }

            if (!isValid)

                return;

            $.ajax({

                url: '/CourtMaster/SaveCourtType',

                type: 'POST',

                headers: {

                    RequestVerificationToken: token

                },

                data: {

                    CourtTypeMastId: $("#CourtTypeMastId").val(),

                    DepartId: $("#DepartId").val(),

                    CourtCategory: $("#CourtCategory").val(),

                    CourtGroupCode: $("#CourtGroupCode").val(),

                    CourtType: $("#CourtType").val(),

                    CourtTypeName: $("#CourtTypeName").val(),

                    CourtTypeName: $("#CourtTypeName").val(),

                    HierarchyLevel: $("#HierarchyLevel").val(),

                    DispOrder: $("#DispOrder").val(),

                    InActive: $("#InActive").is(":checked") ? "F" : "T"

                },

                success: function(r) {

                    if (r.success) {

                        courtTypeModal.hide();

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
                    url: '/CourtMaster/DeleteCourtType',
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

    