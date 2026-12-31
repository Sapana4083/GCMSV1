// @ts-nocheck
        $(function() {

            // ── Init ─────────────────────────────────────────────
            $(document).ready(function() {

                $('#tblDistrict').DataTable({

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

                    columnDefs: [{
                        responsivePriority: 1,
                        targets: 7
                    },
                    {
                        responsivePriority: 2,
                        targets: 0
                    }
                    ],

                    buttons: [{
                        extend: 'print',
                        title: 'District Master'
                    },
                    {
                        extend: 'excelHtml5',
                        title: 'District Master'
                    }
                    ]
                });

            });
            $("#btnPrint").click(function() {

                window.print();

            });

            $("#btnExcel").click(function() {

                let table = document.getElementById("tblState");

                let html = table.outerHTML;

                let url = 'data:application/vnd.ms-excel,' +
                    encodeURIComponent(html);

                let a = document.createElement('a');

                a.href = url;
                a.download = 'District.xls';

                a.click();

            });

            var modal =
                new bootstrap.Modal(
                    document.getElementById("districtModal"));

            $("#btnAddDistrict").click(function() {

                $("#DistrictMastId").val("");
                $("#DistrictName").val("");
                $("#DistrictCode").val("");
                $("#StateName").val("");
                $("#DivisionName").val("");
                $("#DistrictNameEng").val("");
                $("#DistAbr").val("");
                $("#DistNameHinEng").val("");
                $("#InActive").val("");

                modal.show();

            });

            $(document).on("click", ".edit", function() {

                var id = $(this).data("id");

                console.log("District Id:", id);

                $.ajax({
                    url: "/Master/GetDistrict",
                    type: "GET",
                    data: { id: id },

                    success: function(data) {

                        console.log(data);

                        if (data == null) {
                            GCMS.alert("No data returned from server");
                            return;
                        }

                        $("#DistrictMastId").val(data.districtMastId);
                        $("#DistrictName").val(data.districtName);
                        $("#DistrictCode").val(data.districtCode);
                        $("#StateName").val(data.stateName);
                        $("#DivisionName").val(data.divisionName);
                        $("#DistrictNameEng").val(data.districtNameEng);
                        $("#DistAbr").val(data.distAbr);
                        $("#DistNameHinEng").val(data.distNameHinEng);
                        $("#inActive").val(data.inActive);

                        modal.show();
                    },

                    error: function(xhr) {
                        console.log(xhr.responseText);
                        GCMS.alert("Error loading district.");
                    }
                });

            });

            $("#btnSave").click(function() {
                var token = $('input[name="__RequestVerificationToken"]').val();

                $.ajax({

                    url: '/Master/SaveDistrict',

                    type: 'POST',

                    headers: {
                        RequestVerificationToken: token
                    },

                    data: {

                        DistrictMastId: $("#DistrictMastId").val(),

                        DistrictName: $("#DistrictName").val(),

                        DistrictCode: $("#DistrictCode").val(),

                        StateName: $("#StateName").val(),

                        DivisionName: $("#DivisionName").val(),

                        DistrictNameEng: $("#DistrictNameEng").val(),

                        DistAbr: $("#DistAbr").val(),

                        DistNameHinEng: $("#DistNameHinEng").val(),

                        InActice: $("#InActive").val()

                    },

                    success: function(r) {

                        if (r.success) {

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

            $(document).on("click", ".delete", function() {
                var id = $(this).data("id");

                GCMS.confirm("Are you sure?", function() {
                    $.post("/Master/DeleteDistrict",
                        { id: id },
                        function() {
                            location.reload();
                        });
                });

            });

        });

    